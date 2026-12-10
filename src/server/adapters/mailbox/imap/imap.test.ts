// El buzón de verdad contra un puerto que nadie escucha: avisa la falla, corta una conexión o todas.
import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
import type { MailHandlers } from '../../../modules/receipt-upload/index.ts';
import { createImapMailbox } from './index.ts';

const account = {
  host: '127.0.0.1',
  user: 'tickets@example.net',
  password: 'clave',
  receiptsAddress: 'tickets@example.net',
  ownerAddress: 'carlos@example.com',
};

// Un puerto que nadie escucha.
async function closedPort() {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  await new Promise((resolve) => server.close(resolve));
  return port;
}

const handlers = (onError: (error: unknown) => void): MailHandlers => ({
  maxBytes: 1,
  onMail: async () => undefined,
  onTooLarge: () => undefined,
  onError,
});

describe('el buzón de verdad', () => {
  it('sin servidor, avisa la falla; se corta una conexión o todas al apagar', async () => {
    const { mailbox, stop } = createImapMailbox({ port: await closedPort() });
    let listening: { stop(): Promise<void> } | undefined;
    const failed = new Promise<unknown>((resolve) => {
      listening = mailbox.listen(account, handlers(resolve));
    });
    expect(await failed).toBeInstanceOf(Error);
    await listening?.stop();
    mailbox.listen(
      account,
      handlers(() => undefined),
    );
    await stop();
  });

  it('parar sin escuchar no hace nada', async () => {
    await expect(createImapMailbox().stop()).resolves.toBeUndefined();
  });
});
