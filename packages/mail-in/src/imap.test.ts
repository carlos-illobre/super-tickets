import { createServer } from 'node:net';
import { describe, expect, it } from 'vitest';
import { imapConnection } from './imap.ts';

// Un puerto que nadie escucha: se abre y se cierra.
async function closedPort() {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  await new Promise((resolve) => server.close(resolve));
  return port;
}

describe('la conexión de verdad', () => {
  it('arma una conexión nueva cada vez, que falla si no hay servidor', async () => {
    const port = await closedPort();
    const connect = imapConnection({ host: '127.0.0.1', port, user: 'u', password: 'p' });
    const client = connect();
    expect(connect()).not.toBe(client);
    client.on('error', () => undefined);
    await expect(client.connect()).rejects.toThrow();
  });

  it('por omisión, el puerto de IMAP por TLS', () => {
    const client = imapConnection({ host: 'imap.example.com', user: 'u', password: 'p' })();
    expect((client as unknown as { options: { port: number } }).options.port).toBe(993);
  });
});
