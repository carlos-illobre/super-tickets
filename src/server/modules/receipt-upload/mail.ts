// Los mails que llegan al buzón (ADR-013): el puerto del buzón, que conecta main.ts, y qué se hace con
// cada mail. La cuenta la da settings (ADR-018): al guardar otros datos del mail, se corta la conexión
// y se abre otra con los nuevos, o ninguna si quedaron incompletos (08 · R7.7). Se cree solo a los que reenvía Carlos (03 · R3.2); los demás se tiran sin abrirlos ni
// leerlos, y quedan en la auditoría con su remitente y su motivo, una vez por hora por remitente, así
// un aluvión de mails no la llena. El buzón mueve a la Papelera cada mail, tomado o no.
import { type DNSResolver, verifyMail } from '@carlos-illobre/mail-in';
import type { MailboxConfig } from '../../platform/config.ts';
import type { Platform } from '../../platform/modules.ts';
import { uploadSettings } from './settings.ts';

export type MailHandlers = {
  maxBytes: number;
  // Si falla, el mail queda en el buzón para la próxima vuelta.
  onMail(raw: Uint8Array): Promise<void>;
  onTooLarge(mail: { from: string | null; size: number }): void;
  onError(error: unknown): void;
};

// El buzón: empieza a escuchar la cuenta, entrega cada mail y devuelve cómo cortar.
export type Mailbox = {
  listen(account: MailboxConfig, handlers: MailHandlers): { stop(): Promise<void> };
};

// De dónde sale la cuenta y quién avisa que cambió: la fachada de settings.
export type MailboxSource = {
  mailbox(): MailboxConfig | null;
  onMailboxChange(listener: () => void): void;
};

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

// Qué hacer con lo que entrega el buzón de esa cuenta.
function handlersFor(
  platform: Platform,
  account: MailboxConfig,
  options: MailOptions,
  take: TakeMail,
): MailHandlers {
  const note = throttled(platform);
  const verify = {
    sender: account.ownerAddress,
    recipient: account.receiptsAddress,
    receivedBy: settings.receivedBy,
    resolver: options.resolver,
  };
  return {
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
  };
}

// Escucha el buzón, si main.ts dio uno y la cuenta está completa; vuelve a conectar cuando cambia.
export function listenMail(
  platform: Platform,
  options: MailOptions | undefined,
  take: TakeMail,
  source: MailboxSource,
) {
  if (options === undefined) return;
  const start = () => {
    const account = source.mailbox();
    return account === null
      ? undefined
      : options.mailbox.listen(account, handlersFor(platform, account, options, take));
  };
  let current = start();
  // Uno después del otro: la conexión vieja se corta antes de abrir la nueva.
  let turn = Promise.resolve();
  source.onMailboxChange(() => {
    turn = turn.then(async () => {
      await current?.stop();
      current = start();
    });
  });
}
