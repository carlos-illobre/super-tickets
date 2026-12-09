// Inicio desde el servidor (00 · pantalla 1; diseño de app): un solo pedido, con sesión.
import { describe, expect, it } from 'vitest';
import { signInServer, signInWithGoogle } from '../../testing/sign-in.ts';

describe('GET /api/home', () => {
  it('app-E19: sin ninguna compra, Inicio sabe que es la primera vez y la fecha de hoy', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    const response = await server.request('/api/home', { headers: { Cookie: cookie } });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      today: '2026-12-08',
      monthlySpending: null,
      hasPurchases: false,
      receiptsAddress: null,
      pending: { receipts: [], notices: [] },
    });
    await server.close();
  });

  it('sin entrar, contesta session-closed', async () => {
    const server = await signInServer();
    const response = await server.request('/api/home');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'session-closed' });
    await server.close();
  });
});
