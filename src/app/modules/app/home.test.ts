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

  it('con compras, no lo dice', async () => {
    fakeServer({ 'GET /api/home': [200, { ...homeData, hasPurchases: true }] });
    await openSignedIn();
    await waitFor(() => expect(homeKit.loading()).toBe(false));
    expect(homeKit.firstTime()).toBe(false);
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
    let answer: (value: void) => void = () => undefined;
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
