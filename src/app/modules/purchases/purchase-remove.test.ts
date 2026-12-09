// Borrar una compra (04 · R5; E13, E14): «Borrar compra» pide confirmación con la compra y su total;
// al confirmar se borra con la versión que se ve y se vuelve a donde estaba; al cancelar, no cambia
// nada. Sin conexión no se borra (R4.5).
import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { diarcoPurchase, openPurchase } from '../../testing/purchases.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';

const remove = 'DELETE /api/purchases/p1';
const removals = (server: Awaited<ReturnType<typeof openPurchase>>) =>
  server.calls.filter((call) => call.route === remove).map((call) => call.body);
const onPurchase = () => screen.queryByRole('main', { name: 'Compra' }) !== null;

describe('borrar una compra', () => {
  it('purchases-E13: pide confirmación y, al confirmar, la borra y vuelve a donde estaba', async () => {
    const server = await openPurchase(diarcoPurchase({ version: 4 }), [500, {}], {
      [remove]: [204, null],
    });
    await purchaseKit.remove();
    expect(purchaseKit.confirmation()).toEqual([
      '¿Borrar la compra de Diarco Barrio del 06/12 por $ 62.682,88?',
      'No se puede recuperar.',
    ]);
    await purchaseKit.confirmRemove();
    await waitFor(() => expect(onPurchase()).toBe(false));
    expect(removals(server)).toEqual([{ version: 4 }]);
  });

  it('purchases-E14: al cancelar no cambia nada', async () => {
    const server = await openPurchase(diarcoPurchase(), [500, {}], { [remove]: [204, null] });
    await purchaseKit.remove();
    await purchaseKit.cancelRemove();
    expect(purchaseKit.confirmation()).toBeNull();
    expect(onPurchase()).toBe(true);
    expect(removals(server)).toEqual([]);
  });

  it('si otro celular la cambió, se trae como quedó; si no sale, lo dice', async () => {
    const server = await openPurchase(diarcoPurchase(), [500, {}], {
      [remove]: [409, { error: 'stale' }],
    });
    await purchaseKit.remove();
    await purchaseKit.confirmRemove();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('La compra cambió en otro celular: se ve como quedó.'),
    );
    await waitFor(() =>
      expect(server.calls.filter((call) => call.route === 'GET /api/purchases/p1')).toHaveLength(2),
    );
    server.set(remove, [500, {}]);
    await purchaseKit.remove();
    await purchaseKit.confirmRemove();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo borrar la compra. Revisá la conexión.'),
    );
    expect(onPurchase()).toBe(true);
  });

  it('sin conexión no se borra', async () => {
    const server = await openPurchase(diarcoPurchase(), [500, {}]);
    server.goOffline();
    await waitFor(() => expect(purchaseKit.can('Borrar compra')).toBe(false));
  });
});
