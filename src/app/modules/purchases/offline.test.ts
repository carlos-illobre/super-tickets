// Sin conexión (00 · R3.2; 04 · R4.5; app-E06, purchases-E12): se ve lo último que se vio, arriba
// «Sin conexión», y nada que cambie datos se puede tocar: ni corregir ni borrar.
// Lo que no se vio no se puede traer.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { diarcoPurchase, purchaseRowOf, purchasesMonthOf } from '../../testing/purchases.ts';
import { fakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';
import { purchasesKit } from '../../views/standard/purchases/purchases-kit.ts';

const diciembre = purchasesMonthOf([purchaseRowOf()]);

async function openPurchases() {
  const server = fakeServer({
    'GET /api/purchases': [200, diciembre],
    'GET /api/purchases?month=2026-12': [200, diciembre],
    'GET /api/purchases/p1': [200, diarcoPurchase()],
  });
  await openSignedIn();
  await frameKit.go('Compras');
  await waitFor(() => expect(purchasesKit.rows()).toHaveLength(1));
  return server;
}

describe('sin conexión', () => {
  it('app-E06: con Compras abierta se ven las compras que ya estaban, «Sin conexión» arriba', async () => {
    const server = await openPurchases();
    act(() => server.goOffline());
    expect(frameKit.offline()).toMatch(/^Sin conexión · Última actualización/);
    expect(purchasesKit.rows()).toHaveLength(1);
  });

  it('purchases-E12: la compra que ya se vio se ve igual, pero no se corrige ni se borra', async () => {
    const server = await openPurchases();
    await purchasesKit.open('Diarco Barrio');
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
    await purchaseKit.back();
    act(() => server.goOffline());
    await purchasesKit.open('Diarco Barrio');
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
    expect(purchaseKit.can('Borrar compra')).toBe(false);
    expect(purchaseKit.can('Fecha 06/12/2026')).toBe(false);
    expect(purchaseKit.hint()).toBe('Tocá un dato para corregirlo. Se guarda solo.');
  });

  it('el mes o la compra que no se vio no se puede traer: lo dice', async () => {
    const server = await openPurchases();
    act(() => server.goOffline());
    await purchasesKit.press('Mes anterior');
    await waitFor(() =>
      expect(purchasesKit.message()).toBe('No se pudo traer las compras. Revisá la conexión.'),
    );
    await frameKit.go('Compras');
    await waitFor(() => expect(purchasesKit.rows()).toHaveLength(1));
    await purchasesKit.open('Diarco Barrio');
    await waitFor(() =>
      expect(purchaseKit.message()).toBe('No se pudo traer la compra. Revisá la conexión.'),
    );
  });
});
