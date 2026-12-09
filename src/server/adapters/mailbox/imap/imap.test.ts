import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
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

describe('el buzón de verdad', () => {
  it('sin servidor, avisa la falla y para cuando se le pide', async () => {
    const { mailbox, stop } = createImapMailbox({ ...account, port: await closedPort() });
    const failed = new Promise<unknown>((resolve) =>
      mailbox.listen({
        maxBytes: 1,
        onMail: async () => undefined,
        onTooLarge: () => undefined,
        onError: resolve,
      }),
    );
    expect(await failed).toBeInstanceOf(Error);
    await stop();
  });

  it('parar antes de escuchar no hace nada; sin puerto, el de IMAP por TLS', async () => {
    await expect(createImapMailbox(account).stop()).resolves.toBeUndefined();
  });
});
