// Inicio desde el servidor (00 · pantalla 1; diseño de app): un solo pedido, con sesión.
import { describe, expect, it } from 'vitest';
import { mailServer, receiptsAddress } from '../../testing/mail.ts';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';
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

  it('app-E19: con el buzón configurado, trae la dirección para reenviar los tickets (R2.4)', async () => {
    const mail = await mailServer();
    const home = await (await mail.json('GET', '/api/home')).json();
    expect(home.receiptsAddress).toBe(receiptsAddress);
  });

  it('app-E01: con compras, trae el gasto del mes y lo del mes pasado a esta altura', async () => {
    const tools = await purchasesServer();
    const home = async () =>
      (await (await tools.get('/api/home')).json()).monthlySpending as Record<string, unknown>;
    await tools.save(diarcoRead());
    // El primer mes: no hay con qué comparar.
    expect(await home()).toEqual({
      spentCents: 7_708_215,
      lastMonthSoFarCents: 0,
      changePercent: null,
      isFirstMonth: true,
    });
    // Del 1 al 8 de noviembre cuenta; el 9, no.
    const november = (date: string, receiptNumber: string, totalCents: number) =>
      tools.save({ ...diarcoRead(), date, receiptNumber, totalCents, lines: [] });
    await november('2026-11-08', '1-1', 5_000_000);
    await november('2026-11-09', '1-2', 1_000_000);
    const spending = await home();
    expect(spending).toMatchObject({ lastMonthSoFarCents: 5_000_000, isFirstMonth: false });
    expect(spending.changePercent).toBeCloseTo(54.16, 2);
  });

  it('sin entrar, contesta session-closed', async () => {
    const server = await signInServer();
    const response = await server.request('/api/home');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'session-closed' });
    await server.close();
  });
});
