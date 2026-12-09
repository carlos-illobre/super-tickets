// La conexión de verdad con un buzón: ImapFlow, por TLS, sin registro (diría direcciones). Cada
// llamada arma una conexión nueva, que es lo que pide `listenMailbox`.
import { ImapFlow } from 'imapflow';
import type { ImapClient } from './listener.ts';

export type ImapAccount = {
  host: string;
  // 993 si no se dice: IMAP sobre TLS.
  port?: number | undefined;
  user: string;
  password: string;
};

export const imapConnection =
  ({ host, port = 993, user, password }: ImapAccount) =>
  (): ImapClient =>
    new ImapFlow({
      host,
      port,
      secure: true,
      auth: { user, pass: password },
      logger: false,
    }) as unknown as ImapClient;
