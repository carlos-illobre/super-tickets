// La tolerancia en el servidor (08 · R2.1): arranca en $ 100, es un entero de pesos de $ 0 a
// $ 100.000 y se cambia con la versión, devolviendo el cambio inverso para «Deshacer».
import { describe, expect, it } from 'vitest';
import { testServer } from '../../testing/server.ts';
import { testServices } from '../../testing/services.ts';
import { signInServer, signInWithGoogle } from '../../testing/sign-in.ts';
import { settingsModule } from './index.ts';

const noCosts = {
  monthCosts: async () => ({ totalMicroUsd: 0, readings: [] }),
  monthlyTotals: async () => [],
};

async function setup() {
  const server = await signInServer();
  const { cookie } = await signInWithGoogle(server);
  const put = (body: unknown, withCookie = true) =>
    server.request('/api/settings/tolerance', {
      method: 'PUT',
      body: JSON.stringify(body),
      headers: withCookie ? { Cookie: cookie } : {},
    });
  return { server, put };
}

describe('la tolerancia', () => {
  it('arranca en $ 100 y la fachada la tiene en memoria', async () => {
    const { module, settings } = settingsModule({
      costs: noCosts,
      purchases: { summaries: async () => new Map() },
      devices: {
        list: async () => ({ today: '2026-12-08', canTrustThisDevice: false, trustedDevices: [] }),
      },
      confirmations: { verify: async () => false },
      aiModels: testServices.aiModels,
    });
    const server = await testServer([module]);
    expect(settings.balanceToleranceCents()).toBe(10_000);
    await server.close();
  });

  it('se cambia con su versión y devuelve el cambio inverso; vale enseguida', async () => {
    const { server, put } = await setup();
    const changed = await put({ balanceToleranceCents: 20_000, version: 1 });
    expect(changed.status).toBe(200);
    const { undo } = await changed.json();
    expect(undo).toEqual({ balanceToleranceCents: 10_000, version: 2 });
    // Con una versión vieja no se pisa.
    const stale = await put({ balanceToleranceCents: 0, version: 1 });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toEqual({ error: 'stale' });
    expect(await (await put(undo)).json()).toEqual({
      balanceToleranceCents: 10_000,
      undo: { balanceToleranceCents: 20_000, version: 3 },
    });
    await server.close();
  });

  it('settings-E04: $ 150.000 no se guarda; tampoco centavos ni negativos; sin sesión, 401', async () => {
    const { server, put } = await setup();
    for (const balanceToleranceCents of [15_000_000, 10_050, -100])
      expect((await put({ balanceToleranceCents, version: 1 })).status).toBe(400);
    expect((await put({ balanceToleranceCents: 10_000_000, version: 1 })).status).toBe(200);
    expect((await put({ balanceToleranceCents: 0, version: 2 }, false)).status).toBe(401);
    await server.close();
  });
});
