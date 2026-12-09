// Inicio (00 · pantalla 1, R2.4, R3.1, R3.4, R3.7): la primera vez, sin compras; un solo pedido al
// abrirse y nada más mientras no se toca; si falla, qué hacer.
import { act, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer } from '../../testing/server.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';

const homeData = {
  today: '2026-12-08',
  monthlySpending: null,
  hasPurchases: false,
  receiptsAddress: null,
  pending: { receipts: [], notices: [] },
};

afterEach(() => vi.useRealTimers());

describe('Inicio', () => {
  it('app-E19: sin ninguna compra, dice «Sacale una foto a tu primer ticket»', async () => {
    await openSignedIn();
    await waitFor(() => expect(homeKit.firstTime()).toBe(true));
  });

  it('app-E19: con el buzón en el servidor, también «También podés reenviar un ticket por mail», y «Ver cómo» lleva a Configuración (R2.4)', async () => {
    fakeServer({ 'GET /api/home': [200, { ...homeData, receiptsAddress: 'tickets@example.net' }] });
    await openSignedIn();
    await waitFor(() => expect(homeKit.byMail()).toBe(true));
    await homeKit.seeMail();
    expect(location.pathname).toBe('/settings');
  });

  it('sin buzón en el servidor, no lo ofrece', async () => {
    await openSignedIn();
    await waitFor(() => expect(homeKit.firstTime()).toBe(true));
    expect(homeKit.byMail()).toBe(false);
  });

  it('con compras, no lo dice', async () => {
    fakeServer({ 'GET /api/home': [200, { ...homeData, hasPurchases: true }] });
    await openSignedIn();
    await waitFor(() => expect(homeKit.loading()).toBe(false));
    expect(homeKit.firstTime()).toBe(false);
    expect(homeKit.byMail()).toBe(false);
  });

  it('app-E01: con compras, el gasto del mes debajo de «Cargar ticket», con lo del mes pasado a esta altura; tocarlo lleva a Gastos', async () => {
    const spending = {
      spentCents: 41_230_000,
      lastMonthSoFarCents: 38_015_020,
      changePercent: 8.456,
      isFirstMonth: false,
    };
    const server = fakeServer({
      'GET /api/home': [200, { ...homeData, hasPurchases: true, monthlySpending: spending }],
    });
    await openSignedIn();
    await waitFor(() =>
      expect(homeKit.spending()).toEqual([
        'Diciembre',
        '$ 412.300,00',
        'A esta altura del mes pasado llevabas $ 380.150,20 (+8,5 %)',
      ]),
    );
    expect(homeKit.firstTime()).toBe(false);
    // Sin nada el mes pasado a esta altura, sin cambio; el primer mes, lo dice.
    const home = (monthlySpending: object): [number, object] => [
      200,
      { ...homeData, hasPurchases: true, monthlySpending },
    ];
    server.set('GET /api/home', home({ ...spending, lastMonthSoFarCents: 0, changePercent: null }));
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() =>
      expect(homeKit.spending()?.[2]).toBe('A esta altura del mes pasado llevabas $ 0,00'),
    );
    server.set('GET /api/home', home({ ...spending, isFirstMonth: true }));
    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() =>
      expect(homeKit.spending()?.[2]).toBe('Es tu primer mes: todavía no hay con qué comparar.'),
    );
    // Tocarlo lleva a Gastos (R2.2).
    await homeKit.openSpending();
    await waitFor(() => expect(location.pathname).toBe('/spending'));
  });

  it('app-E10: abierta en Inicio y sin tocarla, en una hora no le pide nada al servidor', async () => {
    const server = fakeServer();
    await openSignedIn();
    await waitFor(() => expect(homeKit.firstTime()).toBe(true));
    const before = server.asked().length;
    vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60 * 60_000);
    });
    expect(server.asked().length).toBe(before);
  });

  it('al volver a la vista, se pone al día con un pedido', async () => {
    const server = fakeServer();
    await openSignedIn();
    await waitFor(() => expect(homeKit.firstTime()).toBe(true));
    const before = server.asked().length;
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(server.asked().length).toBe(before);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(server.asked().slice(before)).toEqual(['GET /api/home']));
  });

  it('app-E11: si no pudo traer Inicio, dice qué pasó y «Reintentar» lo trae', async () => {
    const server = fakeServer({ 'GET /api/home': [500, { error: 'internal' }] });
    await openSignedIn();
    await waitFor(() => expect(homeKit.failed()).toBe(true));
    server.set('GET /api/home', [200, homeData]);
    await homeKit.retry();
    await waitFor(() => expect(homeKit.firstTime()).toBe(true));
    expect(homeKit.failed()).toBe(false);
  });

  it('mientras carga, muestra dónde va a aparecer', async () => {
    let answer: () => void = () => undefined;
    const waiting = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const server = fakeServer();
    server.set('GET /api/home', () => [200, homeData]);
    const realFetch = globalThis.fetch;
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path === '/api/home') await waiting;
      return realFetch(path, init);
    });
    await openSignedIn();
    expect(homeKit.loading()).toBe(true);
    answer();
    await waitFor(() => expect(homeKit.loading()).toBe(false));
  });
});
