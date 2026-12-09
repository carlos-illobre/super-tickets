// Mails armados para las pruebas: un mail con sus adjuntos, firmado con DKIM con una llave propia, y
// el DNS que da esa llave; y lo que escribe quien lo recibe. Así se prueba la verificación de verdad,
// sin una cuenta de correo.
import { generateKeyPairSync } from 'node:crypto';
import { type DNSResolver, dkimSign } from 'mailauth';

export type TestAttachment = { filename: string; contentType: string; bytes: Uint8Array };

export type TestMail = {
  from: string;
  to: string;
  cc?: string;
  subject?: string;
  // Sin decir, uno fijo; `null`, sin Message-ID.
  messageId?: string | null;
  text?: string;
  html?: string;
  attachments?: readonly TestAttachment[];
};

const wrap = (base64: string) => base64.replace(/.{1,76}/g, '$&\r\n');

function bodyOf(mail: TestMail, boundary: string) {
  const textPart = mail.html
    ? ['Content-Type: text/html; charset=utf-8', '', mail.html]
    : ['Content-Type: text/plain; charset=utf-8', '', mail.text ?? ''];
  if (!mail.attachments?.length) return textPart;
  const parts = mail.attachments.map((attachment) => [
    `--${boundary}`,
    `Content-Type: ${attachment.contentType}; name="${attachment.filename}"`,
    `Content-Disposition: attachment; filename="${attachment.filename}"`,
    'Content-Transfer-Encoding: base64',
    '',
    wrap(Buffer.from(attachment.bytes).toString('base64')),
  ]);
  return [
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    ...textPart,
    ...parts.flat(),
    `--${boundary}--`,
    '',
  ];
}

// El mail crudo, sin firmar.
export function composeMail(mail: TestMail): string {
  const headers = [
    `From: ${mail.from}`,
    `To: ${mail.to}`,
    ...(mail.cc ? [`Cc: ${mail.cc}`] : []),
    `Subject: ${mail.subject ?? 'Fwd: ticket'}`,
    ...(mail.messageId === null ? [] : [`Message-ID: ${mail.messageId ?? '<prueba@example.com>'}`]),
    'Date: Thu, 10 Dec 2026 10:00:00 -0300',
    'MIME-Version: 1.0',
  ];
  return [...headers, ...bodyOf(mail, 'limite-de-prueba')].join('\r\n');
}

export type SignOptions = {
  // Las cabeceras que cubre la firma; por omisión, From, To, Cc, Subject y Message-ID.
  headers?: readonly string[];
  // Firmar solo los primeros bytes del cuerpo (l=).
  bodyLength?: number;
  // Otro dominio firmante que el de la llave del DNS.
  domain?: string;
};

// Una llave DKIM para `domain`, el DNS que la publica y cómo firmar con ella.
export function testSigner(domain: string, selector = 'prueba') {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const record = `v=DKIM1; k=rsa; p=${publicKey.export({ type: 'spki', format: 'der' }).toString('base64')}`;
  const resolver: DNSResolver = async (name, type) => {
    if (type === 'TXT' && name === `${selector}._domainkey.${domain}`) return [[record]];
    throw Object.assign(new Error(`${name} no existe`), { code: 'ENOTFOUND' });
  };
  return {
    resolver,
    async sign(raw: string, options: SignOptions = {}): Promise<string> {
      const signed = await dkimSign(raw, {
        signTime: new Date('2026-12-01T00:00:00Z'),
        headerList: [...(options.headers ?? ['From', 'To', 'Cc', 'Subject', 'Message-ID'])],
        signatureData: [
          {
            signingDomain: options.domain ?? domain,
            selector,
            privateKey: pem,
            ...(options.bodyLength === undefined ? {} : { maxBodyLength: options.bodyLength }),
          },
        ],
      });
      return signed.signatures + raw;
    },
  };
}

// Lo que escribe arriba quien recibe el mail.
export const receivedBy = (raw: string, servId: string, dmarc = 'pass') =>
  `Authentication-Results: ${servId};\r\n dkim=pass header.i=@example.com;\r\n dmarc=${dmarc} header.from=example.com\r\n${raw}`;

export const bytesOf = (raw: string) => new TextEncoder().encode(raw);
