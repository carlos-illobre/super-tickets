// Verificar que un mail lo mandó de verdad quien dice (ADR-013 de Super Tickets), sobre el mail crudo y
// sin abrir sus partes: el From se falsifica, así que hace falta la firma DKIM del servidor de correo
// del remitente, alineada con su dominio, que cubra el From, el destinatario y el cuerpo entero; y,
// como segunda opinión, lo que escribió quien lo recibió.
import { type DNSResolver, dkimVerify } from 'mailauth';
import { addressesIn, domainOf, type Header, headersOf, valuesOf } from './headers.ts';

export type VerifyOptions = {
  // La única dirección que se acepta en el From.
  sender: string;
  // La dirección que tiene que estar en el To o el Cc firmados: la del buzón.
  recipient: string;
  // Quién recibió el mail (el `authserv-id` de su Authentication-Results, `mx.google.com` en Gmail).
  receivedBy: string;
  // El DNS de las llaves DKIM; en las pruebas, uno armado.
  resolver?: DNSResolver | undefined;
};

// Por qué no se acepta: otro remitente (o más de uno), lo que dijo quien lo recibió, sin una firma
// que sirva, o el buzón no está entre los destinatarios firmados.
export type Rejection = 'sender' | 'receiver' | 'signature' | 'recipient';

export type Verdict =
  | { ok: true; from: string; messageId: string | null }
  | { ok: false; from: string | null; reason: Rejection };

type Signature = Awaited<ReturnType<typeof dkimVerify>>['results'][number];

// El dominio firmante es el del remitente o uno de sus padres (la alineación de DMARC), con un punto
// al menos: «com» no alinea nada.
const aligned = (fromDomain: string, signing: string) =>
  signing.includes('.') && (fromDomain === signing || fromDomain.endsWith(`.${signing}`));

// Una firma que pasa trae siempre su dominio y lo que firmó.
type Passed = Signature & {
  signingDomain: string;
  signingHeaders: { keys: string; headers: string[] };
};

const signedNames = (signature: Passed) =>
  signature.signingHeaders.keys.split(':').map((name) => name.trim().toLowerCase());

// Una firma que sirve: válida, alineada, sobre el From y el To, y sobre el cuerpo entero (sin l=).
function usable(signature: Signature, fromDomain: string): signature is Passed {
  if (signature.status.result !== 'pass') return false;
  const names = signedNames(signature as Passed);
  return (
    aligned(fromDomain, (signature.signingDomain as string).toLowerCase()) &&
    !signature.canonBodyLengthLimited &&
    names.includes('from') &&
    names.includes('to')
  );
}

// El destinatario, en el To o el Cc que cubre la firma.
function signedRecipients(signature: Passed) {
  return signature.signingHeaders.headers
    .filter((line) => /^(to|cc)\s*:/i.test(line))
    .flatMap((line) => addressesIn(line.slice(line.indexOf(':') + 1)));
}

// La primera Authentication-Results es la de quien lo recibió (las demás pueden venir en el mail).
function receiverSaysPass(headers: readonly Header[], receivedBy: string) {
  const [first] = valuesOf(headers, 'authentication-results');
  if (first === undefined) return false;
  const servId = first.split(';')[0]?.trim().split(/\s+/)[0]?.toLowerCase();
  return servId === receivedBy.toLowerCase() && /(^|[\s;])dmarc=pass\b/i.test(first);
}

// El único remitente, o nada si hay más de uno o ninguno.
function senderOf(headers: readonly Header[]) {
  const fields = valuesOf(headers, 'from');
  const addresses = fields.flatMap(addressesIn);
  return fields.length === 1 && addresses.length === 1 ? (addresses[0] as string) : null;
}

export async function verifyMail(raw: Uint8Array, options: VerifyOptions): Promise<Verdict> {
  const headers = headersOf(raw);
  const from = senderOf(headers);
  const fromAny = valuesOf(headers, 'from').flatMap(addressesIn)[0] ?? null;
  if (from !== options.sender.toLowerCase()) return { ok: false, from: fromAny, reason: 'sender' };
  if (!receiverSaysPass(headers, options.receivedBy))
    return { ok: false, from, reason: 'receiver' };
  const { results } = await dkimVerify(Buffer.from(raw), {
    ...(options.resolver ? { resolver: options.resolver } : {}),
  });
  const signatures = results.filter((signature) => usable(signature, domainOf(from)));
  if (signatures.length === 0) return { ok: false, from, reason: 'signature' };
  const recipient = options.recipient.toLowerCase();
  if (!signatures.some((signature) => signedRecipients(signature).includes(recipient)))
    return { ok: false, from, reason: 'recipient' };
  return { ok: true, from, messageId: valuesOf(headers, 'message-id')[0] ?? null };
}
