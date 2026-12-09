// La lista de las compras (04 · pantalla 1, R2; E01, E05–E07): el mes en curso al abrir Compras, la
// más nueva arriba, «anterior» hasta el primer mes con compras, sin «siguiente» en el mes en curso;
// el mes sin compras y la primera vez, sin ninguna.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { diarcoPurchase, purchaseRowOf, purchasesMonthOf } from '../../testing/purchases.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';
import { purchasesKit } from '../../views/standard/purchases/purchases-kit.ts';

const diarco = purchaseRowOf();
const carrefour = purchaseRowOf({
  id: 'p2',
  store: { name: 'Carrefour', logo: null, initial: 'C', color: 1 },
  branch: null,
  date: '2026-12-07',
  time: null,
  totalCents: 1_250_000,
  notBalancedByCents: 30_000,
});
const november = purchasesMonthOf(
  [purchaseRowOf({ id: 'p3', date: '2026-11-20', time: '10:05', totalCents: 5_000_000 })],
  { month: '2026-11', isCurrent: false },
);

async function openPurchases(routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/purchases': [200, purchasesMonthOf([carrefour, diarco])],
    'GET /api/purchases?month=2026-11': [200, november],
    'GET /api/purchases?month=2026-12': [200, purchasesMonthOf([carrefour, diarco])],
    ...routes,
  });
  await openSignedIn();
  await frameKit.go('Compras');
  return server;
}

describe('la lista de las compras', () => {
  it('stores-E15, E19, E20: Carrefour y Disco con su logo; Jumbo, del mismo CUIT que Disco, con su «J»', async () => {
    const chain = (name: string, logo: 'carrefour' | 'disco' | null) => ({
      name,
      logo,
      initial: name.charAt(0),
      color: 2,
    });
    await openPurchases({
      'GET /api/purchases': [
        200,
        purchasesMonthOf([
          purchaseRowOf({ id: 'p1', store: chain('Carrefour', 'carrefour') }),
          purchaseRowOf({ id: 'p2', store: chain('Disco', 'disco') }),
          purchaseRowOf({ id: 'p3', store: chain('Jumbo', null) }),
        ]),
      ],
    });
    await waitFor(() => expect(purchasesKit.rows()).toHaveLength(3));
    expect(purchasesKit.marks()).toEqual(['logo carrefour', 'logo disco', 'J']);
  });

  it('purchases-E01: el ticket de Diarco en diciembre, con su sucursal, el día, la hora y el total, sin marca', async () => {
    await openPurchases({ 'GET /api/purchases': [200, purchasesMonthOf([diarco])] });
    await waitFor(() => expect(purchasesKit.month()).toBe('Diciembre 2026'));
    expect(purchasesKit.summary()).toBe('1 compra · $ 77.082,15');
    expect(purchasesKit.rows()).toEqual([
      ['Diarco Barrio', '383 · Av. San Martín 546', null, '$ 77.082,15', '06/12 · 18:54'],
    ]);
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Compras');
  });

  it('purchases-E05: la más nueva arriba, con la marca «no cierra»; «anterior» lleva a noviembre', async () => {
    await openPurchases();
    await waitFor(() => expect(purchasesKit.summary()).toBe('2 compras · $ 89.582,15'));
    expect(purchasesKit.rows()).toEqual([
      ['Carrefour', 'sin sucursal', 'no cierra por $ 300,00', '$ 12.500,00', '07/12'],
      ['Diarco Barrio', '383 · Av. San Martín 546', null, '$ 77.082,15', '06/12 · 18:54'],
    ]);
    await purchasesKit.press('Mes anterior');
    await waitFor(() => expect(purchasesKit.month()).toBe('Noviembre 2026'));
    expect(location.pathname).toBe('/purchases/month/2026-11');
    expect(purchasesKit.rows()).toEqual([
      ['Diarco Barrio', '383 · Av. San Martín 546', null, '$ 50.000,00', '20/11 · 10:05'],
    ]);
    // Noviembre es el primer mes con compras: no hay más atrás; «siguiente» vuelve a diciembre.
    expect(purchasesKit.can('Mes anterior')).toBe(false);
    await purchasesKit.press('Mes siguiente');
    await waitFor(() => expect(purchasesKit.month()).toBe('Diciembre 2026'));
    expect(location.pathname).toBe('/purchases/month/2026-12');
  });

  it('purchases-E06: en el mes en curso no hay «siguiente»', async () => {
    await openPurchases();
    await waitFor(() => expect(purchasesKit.month()).toBe('Diciembre 2026'));
    expect(purchasesKit.can('Mes siguiente')).toBe(false);
    expect(purchasesKit.can('Mes anterior')).toBe(true);
  });

  it('purchases-E07: un mes sin compras dice «No hay compras en noviembre 2026»', async () => {
    await openPurchases({
      'GET /api/purchases?month=2026-11': [
        200,
        purchasesMonthOf([], { month: '2026-11', isCurrent: false, firstMonth: '2026-10' }),
      ],
    });
    await waitFor(() => expect(purchasesKit.month()).toBe('Diciembre 2026'));
    await purchasesKit.press('Mes anterior');
    await waitFor(() => expect(purchasesKit.message()).toBe('No hay compras en noviembre 2026'));
    expect(purchasesKit.summary()).toBe('0 compras · $ 0,00');
  });

  it('sin ninguna compra, «Todavía no cargaste ningún ticket» y «Cargar ticket» lleva a la cámara', async () => {
    await openPurchases({
      'GET /api/purchases': [200, purchasesMonthOf([], { firstMonth: null })],
    });
    await waitFor(() => expect(purchasesKit.message()).toBe('Todavía no cargaste ningún ticket'));
    await purchasesKit.press('Cargar ticket');
    expect(location.pathname).toBe('/camera');
  });

  it('tocar una compra abre su detalle, y «Volver» regresa a la lista', async () => {
    await openPurchases({ 'GET /api/purchases/p1': [200, diarcoPurchase()] });
    await waitFor(() => expect(purchasesKit.rows()).toHaveLength(2));
    await purchasesKit.open('Diarco Barrio');
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Compras');
    await purchaseKit.back();
    await waitFor(() => expect(purchasesKit.month()).toBe('Diciembre 2026'));
  });

  it('si no se pudo traer, lo dice y «Reintentar» la vuelve a pedir', async () => {
    const server = await openPurchases({ 'GET /api/purchases': 'offline' });
    await waitFor(() =>
      expect(purchasesKit.message()).toBe('No se pudo traer las compras. Revisá la conexión.'),
    );
    server.set('GET /api/purchases', [200, purchasesMonthOf([diarco])]);
    await purchasesKit.press('Reintentar');
    await waitFor(() => expect(purchasesKit.rows()).toHaveLength(1));
  });

  it('se vuelve a pedir al volver la conexión', async () => {
    const server = await openPurchases();
    await waitFor(() => expect(purchasesKit.rows()).toHaveLength(2));
    act(() => server.goOffline());
    const before = server.asked().length;
    act(() => server.goOnline());
    await waitFor(() => expect(server.asked().slice(before)).toContain('GET /api/purchases'));
  });
});
