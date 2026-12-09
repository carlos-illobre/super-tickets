// El QR fiscal (02 · R2; ADR-011): una dirección de la AFIP (hoy ARCA) con un JSON en base64 que
// trae la fecha, el CUIT, el punto de venta, el número de comprobante y el importe. De ahí salen el
// CUIT, la fecha, el número («02809-00202637») y el total. Un QR que no es fiscal, o no se entiende,
// se ignora (02 · R2.3). La dirección se lee como texto y nunca se visita.
import * as z from 'zod/mini';
import { parseTaxId } from '../tax-id/index.ts';

export type FiscalQr = {
  taxId: string;
  date: string;
  receiptNumber: string;
  totalCents: number;
};

// El tope del texto que se acepta del celular (diseño de receipt-upload, «Seguridad»).
export const maxQrTextLength = 512;

// La dirección se mira como texto (en `src/shared` no hay `URL` ni `atob`): el sitio de la AFIP o
// de ARCA, y el parámetro `p`.
const address = /^https?:\/\/([a-z0-9.-]+)(?::\d+)?(?:\/[^?#]*)?\?([^#]*)/i;
const hosts = /(^|\.)(afip|arca)\.gob\.ar$/i;
const whole = z.number().check(z.int(), z.nonnegative());
const content = z.object({
  fecha: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  cuit: whole,
  ptoVta: whole,
  nroCmp: whole,
  importe: z.number().check(z.nonnegative()),
});

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// La base64, también la de las direcciones («-» y «_») y sin el relleno, a texto. El JSON del QR
// es ASCII: cada byte es una letra.
function decodeBase64(text: string): string | undefined {
  const clean = text.replaceAll('-', '+').replaceAll('_', '/').replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]*$/.test(clean)) return undefined;
  const bits = [...clean].map((letter) => alphabet.indexOf(letter).toString(2).padStart(6, '0'));
  const bytes = bits.join('').match(/.{8}/g) ?? [];
  return String.fromCharCode(...bytes.map((byte) => Number.parseInt(byte, 2)));
}

function readContent(text: string): unknown {
  const [, host = '', query = ''] = address.exec(text) ?? [];
  const encoded = query
    .split('&')
    .find((pair) => pair.startsWith('p='))
    ?.slice(2);
  const json = hosts.test(host) && encoded ? decodeBase64(decodeURIComponent(encoded)) : undefined;
  return json === undefined ? undefined : JSON.parse(json);
}

export function parseFiscalQr(text: string): FiscalQr | null {
  if (text.length > maxQrTextLength) return null;
  let data: unknown;
  try {
    data = readContent(text);
  } catch {
    return null;
  }
  const read = content.safeParse(data);
  if (!read.success) return null;
  const { fecha, cuit, ptoVta, nroCmp, importe } = read.data;
  const taxId = parseTaxId(String(cuit));
  if (!taxId) return null;
  return {
    taxId,
    date: fecha,
    receiptNumber: `${String(ptoVta).padStart(5, '0')}-${String(nroCmp).padStart(8, '0')}`,
    // El importe viene en pesos con decimales: se redondea al centavo una sola vez.
    totalCents: Math.round(importe * 100),
  };
}
