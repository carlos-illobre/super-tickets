// El buzón de verdad (ADR-013): la cuenta de Gmail dedicada, por IMAP IDLE (`mail-in`). Lo conecta
// main.ts cuando el .env configura el buzón; `stop()` lo corta al apagar.
import { imapConnection, listenMailbox } from '@carlos-illobre/mail-in';
import type { Mailbox, MailHandlers } from '../../../modules/receipt-upload/index.ts';
import type { MailboxConfig } from '../../../platform/config.ts';

// Si la conexión se corta, vuelve a probar a los 5 segundos, y la espera crece hasta 5 minutos.
const retry = { firstMs: 5_000, maxMs: 5 * 60_000 };

export function createImapMailbox(account: MailboxConfig & { port?: number }) {
  let listener: { stop(): Promise<void> } | undefined;
  const mailbox: Mailbox = {
    listen(handlers: MailHandlers) {
      listener = listenMailbox({
        connect: imapConnection({ ...account, port: account.port }),
        ...handlers,
        retry,
      });
    },
  };
  return { mailbox, stop: async () => listener?.stop() };
}
