// El buzón de verdad (ADR-013): la casilla de Gmail dedicada, por IMAP IDLE (`mail-in`). Cada
// `listen` abre una conexión con la cuenta que le dan (cambia desde Configuración: ADR-018) y
// devuelve cómo cortarla; `stop()` corta todas al apagar. Lo conecta main.ts.
import { imapConnection, listenMailbox } from '@carlos-illobre/mail-in';
import type { Mailbox } from '../../../modules/receipt-upload/index.ts';

// Si la conexión se corta, vuelve a probar a los 5 segundos, y la espera crece hasta 5 minutos.
const retry = { firstMs: 5_000, maxMs: 5 * 60_000 };

// `port`, solo para las pruebas: si no, el de IMAP por TLS.
export function createImapMailbox({ port }: { port?: number } = {}) {
  const open = new Set<{ stop(): Promise<void> }>();
  const mailbox: Mailbox = {
    listen(account, handlers) {
      const listener = listenMailbox({
        connect: imapConnection({ ...account, port }),
        ...handlers,
        retry,
      });
      open.add(listener);
      return {
        stop: async () => {
          open.delete(listener);
          await listener.stop();
        },
      };
    },
  };
  const stop = async () => {
    await Promise.all([...open].map((listener) => listener.stop()));
    open.clear();
  };
  return { mailbox, stop };
}
