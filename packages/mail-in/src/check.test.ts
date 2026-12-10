// Probar la casilla: entrar y salir; la contraseña rechazada, el servidor que no contesta y el tope.
import { describe, expect, it } from 'vitest';
import { checkMailbox } from './check.ts';
import type { ImapClient } from './listener.ts';

// Una conexión de mentira: entra, rechaza la entrada, falla o no contesta nunca.
function fakeClient(connect: () => Promise<void>) {
  const calls: string[] = [];
  const client = {
    // Una falla de la conexión se escucha y no tira el proceso.
    on: (_event: string, listener: (error: unknown) => void) => listener(new Error('se cortó')),
    connect: async () => {
      calls.push('connect');
      await connect();
    },
    logout: async () => {
      calls.push('logout');
      throw new Error('ya estaba cerrada');
    },
  } as unknown as ImapClient;
  return { connect: () => client, calls };
}

describe('probar la casilla', () => {
  it('entra y sale: anda', async () => {
    const fake = fakeClient(async () => undefined);
    expect(await checkMailbox(fake.connect)).toEqual({ ok: true });
    expect(fake.calls).toEqual(['connect', 'logout']);
  });

  it('la entrada rechazada es la contraseña; lo demás, que no se llegó', async () => {
    const rejected = fakeClient(async () => {
      throw Object.assign(new Error('Command failed'), { authenticationFailed: true });
    });
    expect(await checkMailbox(rejected.connect)).toEqual({ ok: false, problem: 'rejected' });
    const down = fakeClient(async () => {
      throw new Error('ECONNREFUSED');
    });
    expect(await checkMailbox(down.connect)).toEqual({ ok: false, problem: 'unreachable' });
  });

  it('si no contesta a tiempo, no se llegó', async () => {
    const silent = fakeClient(() => new Promise(() => undefined));
    expect(await checkMailbox(silent.connect, 10)).toEqual({ ok: false, problem: 'unreachable' });
  });
});
