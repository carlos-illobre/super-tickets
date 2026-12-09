// Los mails que llegan al buzón (ADR-013): el puerto del buzón, que conecta main.ts, y qué se hace con
// cada mail. Se cree solo a los que reenvía Carlos (03 · R3.2); los demás se tiran sin abrirlos ni
// leerlos, y quedan en la auditoría con su remitente y su motivo, una vez por hora por remitente, así
// un aluvión de mails no la llena. El buzón mueve a la Papelera cada mail, tomado o no.
import { type DNSResolver, verifyMail } from '@carlos-illobre/mail-in';
import { mailboxOf } from '../../platform/config.ts';
import type { Platform } from '../../platform/modules.ts';
import { uploadSettings } from './settings.ts';

export type MailHandlers = {
  maxBytes: number;
  // Si falla, el mail queda en el buzón para la próxima vuelta.
  onMail(raw: Uint8Array): Promise<void>;
  onTooLarge(mail: { from: string | null; size: number }): void;
  onError(error: unknown): void;
};

// El buzón: empieza a escuchar y entrega cada mail.
export type Mailbox = { listen(handlers: MailHandlers): void };

export type MailOptions = {
  mailbox: Mailbox;
  // El DNS de las llaves DKIM; las pruebas dan el suyo.
  resolver?: DNSResolver | undefined;
};

// Un mail verificado: tomarlo (R3.3).
export type TakeMail = (raw: Uint8Array, messageId: string | null) => Promise<void>;

const { mail: settings } = uploadSettings;

// Anota en la auditoría, una vez por ventana por clave.
function throttled(platform: Platform) {
  return (key: string, type: string, data: Record<string, unknown>) => {
    const { allowed } = platform.limiter.hit(`${type}:${key}`, {
      max: 1,
      windowMs: settings.auditEveryMs,
    });
    if (allowed) platform.audit.record({ type, data });
  };
}

// Escucha el buzón, si el .env lo configura y main.ts dio uno.
export function listenMail(platform: Platform, options: MailOptions | undefined, take: TakeMail) {
  const account = mailboxOf(platform.config);
  if (account === null || options === undefined) return;
  const note = throttled(platform);
  const verify = {
    sender: account.ownerAddress,
    recipient: account.receiptsAddress,
    receivedBy: settings.receivedBy,
    resolver: options.resolver,
  };
  options.mailbox.listen({
    maxBytes: settings.maxBytes,
    async onMail(raw) {
      const verdict = await verifyMail(raw, verify);
      if (verdict.ok) return take(raw, verdict.messageId);
      note(verdict.from ?? '', 'mail-discarded', { from: verdict.from, reason: verdict.reason });
    },
    onTooLarge({ from, size }) {
      note(from ?? '', 'mail-discarded', { from, reason: 'too-large', size });
    },
    onError(error) {
      note('', 'mailbox-failed', {
        message: error instanceof Error ? error.message : String(error),
      });
    },
  });
}
