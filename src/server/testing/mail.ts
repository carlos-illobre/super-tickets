// Los tickets por mail en las pruebas del servidor (ADR-013): un buzón de prueba que entrega lo que la
// prueba le manda, el .env con el buzón configurado y mails de Carlos firmados de verdad con una
// llave DKIM de prueba, como los deja Gmail (con su Authentication-Results).
import {
  bytesOf,
  composeMail,
  receivedBy,
  type TestMail,
  testSigner,
} from '@carlos-illobre/mail-in/testing';
import type { MailHandlers } from '../modules/receipt-upload/index.ts';
import type { MailboxConfig } from '../platform/config.ts';
import { uploadServer } from './upload.ts';

export const ownerAddress = 'carlos@example.com';
export const receiptsAddress = 'tickets@example.net';

export const mailConfig = {
  MAILBOX_HOST: 'imap.example.net',
  MAILBOX_USER: receiptsAddress,
  MAILBOX_PASSWORD: 'clave-de-prueba',
  RECEIPTS_ADDRESS: receiptsAddress,
  OWNER_MAIL_ADDRESS: ownerAddress,
};

const signer = testSigner('example.com');

// Un mail de Carlos al buzón, con lo que la prueba cambie; firmado y recibido por Gmail.
export async function signedMail(mail: Partial<TestMail> = {}) {
  const raw = composeMail({ from: `Carlos <${ownerAddress}>`, to: receiptsAddress, ...mail });
  return bytesOf(receivedBy(await signer.sign(raw), 'mx.google.com'));
}

// El buzón de prueba: guarda lo que le pide el módulo al escuchar, con qué cuenta, y cuántas veces
// cortó.
export function testMailbox() {
  let handlers: MailHandlers | undefined;
  const accounts: MailboxConfig[] = [];
  let stops = 0;
  return {
    mailbox: {
      listen(account: MailboxConfig, given: MailHandlers) {
        accounts.push(account);
        handlers = given;
        return {
          stop: async () => {
            stops += 1;
          },
        };
      },
    },
    get handlers(): MailHandlers {
      return handlers as MailHandlers;
    },
    get listening() {
      return handlers !== undefined;
    },
    accounts,
    stops: () => stops,
  };
}

// Un servidor con el buzón configurado y un mail para entregarle.
export async function mailServer({ configured = true } = {}) {
  const box = testMailbox();
  const upload = await uploadServer(configured ? { config: mailConfig } : {}, {
    mail: { mailbox: box.mailbox, resolver: signer.resolver },
  });
  return {
    ...upload,
    box,
    deliver: async (mail: Partial<TestMail> = {}) => box.handlers.onMail(await signedMail(mail)),
    // Lo que anotó el buzón en la auditoría (sin el haber entrado).
    audit: () =>
      upload.server.platform.audit.read(2026).filter(({ type }) => type.startsWith('mail')),
  };
}
