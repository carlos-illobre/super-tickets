// El detalle de una compra (04 · pantalla 2, R3.1–R3.3; E02–E04): los datos del ticket, cada ítem
// con su producto, que lleva a él, lo pagado, los descuentos, el total, el ahorro y la marca «no
// cierra», y «Ver ticket» con las copias chicas. Corregir está en purchase-edit.test.ts.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { milkDetail } from '../../testing/products.ts';
import { diarcoPurchase, purchaseItem } from '../../testing/purchases.ts';
import { homeWith, savedNotice } from '../../testing/receipts.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { productKit } from '../../views/standard/products/product-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';

const copy = () =>
  new Response(new Uint8Array([82, 73, 70, 70]), { headers: { 'Content-Type': 'image/webp' } });

// Abre la compra con «Ver» del aviso de guardado.
async function openPurchase(routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/home': [200, homeWith([], [savedNotice()])],
    'POST /api/receipt-upload/notices/seen': [204, null],
    'GET /api/purchases/p1': [200, diarcoPurchase()],
    'GET /api/purchases/p1/copies/1': copy,
    'GET /api/purchases/p1/copies/2': copy,
    ...routes,
  });
  await openSignedIn();
  await frameKit.act('Ver');
  return server;
}

describe('el detalle de una compra', () => {
  it('purchases-E02: muestra el comercio, la sucursal, la fecha, la hora y el número, y deja marcado Inicio', async () => {
    await openPurchase();
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
    expect(purchaseKit.facts()).toEqual([
      ['Comercio', 'Diarco Barrio'],
      ['Sucursal', '383 · Av. San Martín 546'],
      ['Fecha', '06/12/2026'],
      ['Hora', '18:54'],
      ['Comprobante', '02809-00202637'],
    ]);
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Inicio');
    expect(purchaseKit.hint()).toBe('Tocá un dato para corregirlo. Se guarda solo.');
    expect(purchaseKit.canEdit()).toBe(true);
  });

  it('purchases-E02, purchases-E03: cada ítem con su producto, la descripción y el código, la cantidad por el precio, sus descuentos y lo pagado; el bife en uno de 2,060 kg', async () => {
    await openPurchase();
    await waitFor(() => expect(purchaseKit.itemsTitle()).toBe('2 productos'));
    expect(purchaseKit.items()).toEqual([
      [
        'Cacao en polvo Nesquik 800 g',
        'Cacao Nesquik 800 Gr · 8445291121904',
        '1 un. × $ 13.158,75',
        '$ 13.158,75',
        '15% Billeteras Virtuales −$ 1.973,81',
        'Pagado $ 11.184,94',
      ],
      [
        'Bife de chorizo',
        'Bife De Chorizo En Trozo x Kg · 17637',
        '2,060 kg × $ 24.999,00',
        '$ 51.497,94',
        'Pagado $ 51.497,94',
      ],
    ]);
    expect(purchaseKit.purchaseDiscounts()).toEqual(['Ninguno.']);
    expect(purchaseKit.totals()).toEqual([
      ['Importes', '$ 64.656,69'],
      ['Ahorro', '−$ 1.973,81'],
      ['Total', '$ 62.682,88'],
    ]);
    expect(purchaseKit.notBalanced()).toBeNull();
  });

  it('R3.3: tocar el nombre del producto de un ítem lleva a su producto, y vuelve', async () => {
    await openPurchase({ 'GET /api/products/pr1': [200, milkDetail()] });
    await waitFor(() => expect(purchaseKit.itemsTitle()).toBe('2 productos'));
    await purchaseKit.openProduct('Cacao en polvo Nesquik 800 g');
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
    expect(location.pathname).toBe('/products/pr1');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Inicio');
    await purchaseKit.back();
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
  });

  it('purchases-E04: los descuentos sobre la compra entera; una compra que no cierra lleva su marca y el renglón que no da, resaltado', async () => {
    const lines = [
      purchaseItem({
        productName: 'Leche',
        description: null,
        code: null,
        quantityMilli: null,
        unitPriceCents: null,
        discounts: [],
        amountCents: 600_000,
        paidCents: 540_000,
      }),
      purchaseItem({
        productName: 'Yerba',
        discounts: [],
        quantityMilli: 1000,
        unitPriceCents: 1000,
        amountCents: 1500,
        flagged: true,
      }),
    ];
    await openPurchase({
      'GET /api/purchases/p1': [
        200,
        diarcoPurchase({
          items: lines,
          branch: null,
          time: null,
          receiptNumber: null,
          purchaseDiscounts: [
            { name: 'Cupón', amountCents: 100_000 },
            { name: null, amountCents: 500 },
          ],
          notBalancedByCents: 30_000,
          copyCount: 0,
        }),
      ],
    });
    await waitFor(() => expect(purchaseKit.itemsTitle()).toBe('2 productos'));
    expect(purchaseKit.facts().slice(1)).toEqual([
      ['Sucursal', 'sin sucursal'],
      ['Fecha', '06/12/2026'],
      ['Hora', 'sin hora'],
      ['Comprobante', 'sin número'],
    ]);
    expect(purchaseKit.items()[0]?.slice(1, 3)).toEqual(['sin código', 'sin leer × sin leer']);
    expect(purchaseKit.items()[1]?.at(-1)).toBe(
      '1 un. × $ 10,00 da $ 10,00, no $ 15,00. Tocá para corregir.',
    );
    expect(purchaseKit.flaggedItems()).toEqual(['Yerba']);
    expect(purchaseKit.purchaseDiscounts()).toEqual(['Cupón −$ 1.000,00', 'Descuento −$ 5,00']);
    expect(purchaseKit.notBalanced()).toBe('no cierra por $ 300,00');
    // Sin copias no hay ticket para ver.
    expect(purchaseKit.canSeeReceipt()).toBe(false);
  });

  it('«Ver ticket» abre las copias chicas, una debajo de la otra, con zoom, y se cierra (R3.2)', async () => {
    const server = await openPurchase();
    await waitFor(() => expect(purchaseKit.canSeeReceipt()).toBe(true));
    // Las copias se piden recién al tocar «Ver ticket».
    expect(server.asked()).not.toContain('GET /api/purchases/p1/copies/1');
    await purchaseKit.seeReceipt();
    await waitFor(() => expect(purchaseKit.copies()).toBe(2));
    expect(purchaseKit.captions()).toEqual([
      'Copia 1 de 2',
      'Copia 2 de 2',
      'Copia chica, en blanco y negro. La foto original no se guarda.',
    ]);
    expect(purchaseKit.zoom()).toBe('100%');
    expect(purchaseKit.can('Alejar')).toBe(false);
    await purchaseKit.press('Acercar');
    await purchaseKit.press('Acercar');
    expect(purchaseKit.zoom()).toBe('300%');
    expect(purchaseKit.can('Acercar')).toBe(false);
    await purchaseKit.press('Alejar');
    expect(purchaseKit.zoom()).toBe('200%');
    await purchaseKit.press('Cerrar');
    expect(purchaseKit.copies()).toBe(0);
    expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12');
  });

  it('stores-E19: el comercio lleva su logo chico al lado del nombre', async () => {
    const detail = diarcoPurchase();
    await openPurchase({
      'GET /api/purchases/p1': [200, { ...detail, store: { ...detail.store, logo: 'disco' } }],
    });
    await waitFor(() => expect(purchaseKit.storeMark()).toBe('logo disco'));
    expect(purchaseKit.facts()[0]).toEqual(['Comercio', 'Diarco Barrio']);
  });

  it('receipt-upload-E13: la copia de un ticket que vino en el texto de un mail se ve como texto', async () => {
    await openPurchase({
      'GET /api/purchases/p1': [200, diarcoPurchase({ copyCount: 1 })],
      'GET /api/purchases/p1/copies/1': () =>
        new Response('DIARCO BARRIO\nTOTAL 77.082,15', {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }),
    });
    await waitFor(() => expect(purchaseKit.canSeeReceipt()).toBe(true));
    await purchaseKit.seeReceipt();
    await waitFor(() =>
      expect(purchaseKit.textCopies()).toEqual(['DIARCO BARRIO\nTOTAL 77.082,15']),
    );
    expect(purchaseKit.copies()).toBe(0);
    expect(purchaseKit.captions()).toEqual(['Llegó por mail: la copia es lo que traía el mail.']);
    await purchaseKit.press('Cerrar');
  });

  it('con una sola copia no dice «Copia 1 de 1»; si no llega, lo dice', async () => {
    const server = await openPurchase({
      'GET /api/purchases/p1': [200, diarcoPurchase({ copyCount: 1 })],
      'GET /api/purchases/p1/copies/1': [404, { error: 'not-found' }],
    });
    await waitFor(() => expect(purchaseKit.canSeeReceipt()).toBe(true));
    await purchaseKit.seeReceipt();
    await waitFor(() => expect(purchaseKit.receiptFailed()).toBe(true));
    await purchaseKit.press('Cerrar');
    server.set('GET /api/purchases/p1/copies/1', copy);
    await purchaseKit.seeReceipt();
    await waitFor(() => expect(purchaseKit.copies()).toBe(1));
    expect(purchaseKit.captions()).toEqual([
      'Copia chica, en blanco y negro. La foto original no se guarda.',
    ]);
  });

  it('una compra de un solo ítem dice «1 producto»', async () => {
    await openPurchase({
      'GET /api/purchases/p1': [200, diarcoPurchase({ items: [purchaseItem({})] })],
    });
    await waitFor(() => expect(purchaseKit.itemsTitle()).toBe('1 producto'));
  });

  it('sin conexión no la pide; al volver la conexión, la trae', async () => {
    const server = await openPurchase({ 'GET /api/purchases/p1': [500, { error: 'unexpected' }] });
    await waitFor(() =>
      expect(purchaseKit.message()).toBe('No se pudo traer la compra. Revisá la conexión.'),
    );
    act(() => server.goOffline());
    server.set('GET /api/purchases/p1', [200, diarcoPurchase()]);
    act(() => server.goOnline());
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
  });

  it('una compra que ya no existe lo dice; si no se pudo traer, se reintenta; «Volver» vuelve', async () => {
    const server = await openPurchase({ 'GET /api/purchases/p1': [404, { error: 'not-found' }] });
    await waitFor(() => expect(purchaseKit.message()).toBe('Esta compra ya no existe'));
    server.set('GET /api/purchases/p1', [500, { error: 'unexpected' }]);
    await purchaseKit.back();
    await waitFor(() => expect(frameKit.screen()).toBe('Inicio'));
    history.forward();
    await waitFor(() =>
      expect(purchaseKit.message()).toBe('No se pudo traer la compra. Revisá la conexión.'),
    );
    server.set('GET /api/purchases/p1', [200, diarcoPurchase()]);
    await purchaseKit.retry();
    await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
  });
});
