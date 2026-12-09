// Corregir los datos de una compra (04 · R4.1, R4.2, R4.7; E09, E11, E17): tocar un dato abre su hoja,
// «Listo» lo guarda, la compra se ve como quedó y aparece «Deshacer»; lo obligatorio vacío no se
// guarda y sigue lo de antes; si otro celular la cambió, se trae como quedó.

import type { PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { diarcoPurchase } from '../../testing/purchases.ts';
import { homeWith, savedNotice } from '../../testing/receipts.ts';
import { fakeServer, type Route } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';

const patch = 'PATCH /api/purchases/p1';

async function openPurchase(detail: PurchaseDetail, correct: Route) {
  const server = fakeServer({
    'GET /api/home': [200, homeWith([], [savedNotice()])],
    'POST /api/receipt-upload/notices/seen': [204, null],
    'GET /api/purchases/p1': [200, detail],
    [patch]: correct,
  });
  await openSignedIn();
  await frameKit.act('Ver');
  await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
  return server;
}

const sent = (server: ReturnType<typeof fakeServer>) =>
  server.calls.filter((call) => call.route === patch).map((call) => call.body);

describe('corregir los datos de una compra', () => {
  it('purchases-E09: corregir el total que estaba mal saca la marca «no cierra»; «Deshacer» la vuelve a poner', async () => {
    const wrong = diarcoPurchase({ totalCents: 6_298_288, notBalancedByCents: 30_000 });
    const fixed = diarcoPurchase({ version: 2 });
    const server = await openPurchase(wrong, (body) =>
      (body as { change: { value: number } }).change.value === 6_268_288
        ? [200, { purchase: fixed, undo: { kind: 'total', value: 6_298_288 } }]
        : [200, { purchase: { ...wrong, version: 3 }, undo: { kind: 'total', value: 6_268_288 } }],
    );
    expect(purchaseKit.notBalanced()).toBe('no cierra por $ 300,00');
    await purchaseKit.editTotal();
    expect(purchaseKit.sheetTitle()).toBe('Total');
    expect(purchaseKit.value('Lo que dice el ticket')).toBe('62982,88');
    await purchaseKit.type('Lo que dice el ticket', '62682,88');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(purchaseKit.notBalanced()).toBeNull());
    expect(purchaseKit.totals().at(-1)).toEqual(['Total', '$ 62.682,88']);
    expect(frameKit.notice()).toBe('Total cambiado');
    expect(sent(server)).toEqual([{ version: 1, change: { kind: 'total', value: 6_268_288 } }]);
    await frameKit.undo();
    await waitFor(() => expect(purchaseKit.notBalanced()).toBe('no cierra por $ 300,00'));
    expect(sent(server)[1]).toEqual({ version: 2, change: { kind: 'total', value: 6_298_288 } });
  });

  it('purchases-E11: corregir la fecha manda el día nuevo y la compra se ve con él', async () => {
    const server = await openPurchase(diarcoPurchase(), [
      200,
      {
        purchase: diarcoPurchase({ date: '2026-11-06', version: 2 }),
        undo: { kind: 'date', value: '2026-12-06' },
      },
    ]);
    await purchaseKit.editFact('Fecha');
    expect(purchaseKit.value('Día, mes y año')).toBe('06/12/2026');
    await purchaseKit.type('Día, mes y año', '06/11/2026');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/11'));
    expect(purchaseKit.facts()[2]).toEqual(['Fecha', '06/11/2026']);
    expect(frameKit.notice()).toBe('Fecha cambiada');
    expect(sent(server)).toEqual([{ version: 1, change: { kind: 'date', value: '2026-11-06' } }]);
  });

  it('purchases-E17: sin fecha dice «Falta la fecha. Sigue la de antes.» y no manda nada; sin total, lo mismo', async () => {
    const server = await openPurchase(diarcoPurchase(), [500, {}]);
    await purchaseKit.editFact('Fecha');
    await purchaseKit.type('Día, mes y año', '');
    await purchaseKit.sheetPress('Listo');
    expect(purchaseKit.sheetError()).toBe('Falta la fecha. Sigue la de antes.');
    await purchaseKit.closeSheet();
    expect(purchaseKit.facts()[2]).toEqual(['Fecha', '06/12/2026']);
    await purchaseKit.editTotal();
    await purchaseKit.type('Lo que dice el ticket', '');
    await purchaseKit.sheetPress('Listo');
    expect(purchaseKit.sheetError()).toBe('Falta el total. Sigue el de antes.');
    // Lo que no se entiende se dice como en la revisión.
    await purchaseKit.type('Lo que dice el ticket', 'mucho');
    await purchaseKit.sheetPress('Listo');
    expect(purchaseKit.sheetError()).toBe('Escribí el importe así: 13.158,75');
    expect(sent(server)).toEqual([]);
  });

  it('la sucursal, la hora y el número: cada hoja con lo que dice el ticket, y lo corregido se manda', async () => {
    const server = await openPurchase(
      diarcoPurchase({ branch: 'Av. Rivadavia 100', time: null, receiptNumber: null }),
      [200, { purchase: diarcoPurchase({ version: 2 }), undo: { kind: 'time', value: null } }],
    );
    await purchaseKit.editFact('Sucursal');
    expect(purchaseKit.value('Número de sucursal')).toBe('');
    expect(purchaseKit.value('Dirección')).toBe('Av. Rivadavia 100');
    await purchaseKit.type('Número de sucursal', '383');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() =>
      expect(purchaseKit.facts()[1]).toEqual(['Sucursal', '383 · Av. San Martín 546']),
    );
    await purchaseKit.editFact('Hora');
    await purchaseKit.type('Hora y minutos', '18:54');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(sent(server)).toHaveLength(2));
    await purchaseKit.editFact('Comprobante');
    await purchaseKit.type('Como figura en el ticket', '02809-00202637');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(sent(server)).toHaveLength(3));
    expect(sent(server).map((body) => (body as { change: unknown }).change)).toEqual([
      { kind: 'branch', number: '383', address: 'Av. Rivadavia 100' },
      { kind: 'time', value: '18:54' },
      { kind: 'receiptNumber', value: '02809-00202637' },
    ]);
  });

  it('una sucursal con solo el número se abre con el número', async () => {
    await openPurchase(diarcoPurchase({ branch: '383' }), [500, {}]);
    await purchaseKit.editFact('Sucursal');
    expect(purchaseKit.value('Número de sucursal')).toBe('383');
    expect(purchaseKit.value('Dirección')).toBe('');
  });

  it('una sin sucursal se abre vacía', async () => {
    await openPurchase(diarcoPurchase({ branch: null }), [500, {}]);
    await purchaseKit.editFact('Sucursal');
    expect(purchaseKit.value('Número de sucursal')).toBe('');
  });

  it('si otro celular la cambió, lo dice y la trae como quedó', async () => {
    const server = await openPurchase(diarcoPurchase(), [409, { error: 'stale' }]);
    server.set('GET /api/purchases/p1', [200, diarcoPurchase({ time: '19:30', version: 5 })]);
    await purchaseKit.editFact('Hora');
    await purchaseKit.type('Hora y minutos', '20:00');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(purchaseKit.facts()[3]).toEqual(['Hora', '19:30']));
    expect(frameKit.notice()).toBe('La compra cambió en otro celular: se ve como quedó.');
  });

  it('si no se pudo guardar, lo dice y la compra sigue como estaba', async () => {
    await openPurchase(diarcoPurchase(), 'offline');
    await purchaseKit.editFact('Hora');
    await purchaseKit.type('Hora y minutos', '20:00');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo guardar el cambio. Revisá la conexión.'),
    );
    expect(purchaseKit.facts()[3]).toEqual(['Hora', '18:54']);
  });
});
