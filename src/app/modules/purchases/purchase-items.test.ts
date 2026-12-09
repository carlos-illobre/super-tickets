// Corregir los ítems, los descuentos y el comercio de una compra (04 · R4.1, R4.3; E08, E18): tocar
// un ítem abre su hoja con sus descuentos; «Agregar ítem», «Quitar renglón» y los descuentos sobre
// la compra entera mandan su cambio; tocar el comercio abre la lista para elegir otro, sin crear uno.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { diarcoPurchase, openPurchase, purchaseItem, sent } from '../../testing/purchases.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../../views/standard/purchases/purchase-kit.ts';

const changes = (server: Parameters<typeof sent>[0]) =>
  sent(server).map((body) => (body as { change: unknown }).change);
const saved = (change: Parameters<typeof diarcoPurchase>[0] = {}) =>
  [
    200,
    { purchase: diarcoPurchase({ version: 2, ...change }), undo: { kind: 'removeItem', index: 0 } },
  ] as const;

describe('corregir los ítems de una compra', () => {
  it('purchases-E08: la cantidad del cacao de 1 a 2 se manda y el renglón queda marcado', async () => {
    const flagged = purchaseItem({ quantityMilli: 2000, flagged: true });
    const server = await openPurchase(diarcoPurchase(), [...saved({ items: [flagged] })]);
    await purchaseKit.editLine(0);
    expect(purchaseKit.sheetTitle()).toBe('Corregir renglón');
    expect(purchaseKit.value('Cantidad o peso (un.)')).toBe('1');
    expect(purchaseKit.discountsInSheet()).toBe(1);
    await purchaseKit.type('Cantidad o peso (un.)', '2');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() =>
      expect(purchaseKit.flaggedItems()).toEqual(['Cacao en polvo Nesquik 800 g']),
    );
    expect(frameKit.notice()).toBe('Corregido: Cacao en polvo Nesquik 800 g');
    expect(changes(server)).toEqual([
      {
        kind: 'item',
        index: 0,
        line: {
          description: 'Cacao Nesquik 800 Gr',
          code: '8445291121904',
          quantityMilli: 2000,
          unit: 'unit',
          unitPriceCents: 1_315_875,
          amountCents: 1_315_875,
          discounts: [{ name: '15% Billeteras Virtuales', amountCents: 197_381 }],
        },
      },
    ]);
  });

  it('«Agregar ítem» manda el nuevo y «Quitar renglón» quita uno', async () => {
    const server = await openPurchase(diarcoPurchase(), [...saved()]);
    await purchaseKit.press('Agregar ítem');
    await purchaseKit.type('Descripción del ticket', 'Pan Lactal');
    await purchaseKit.type('Cantidad o peso (un.)', '1');
    await purchaseKit.type('Importe', '3000');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(changes(server)).toHaveLength(1));
    await purchaseKit.editLine(1);
    await purchaseKit.sheetPress('Quitar renglón');
    await waitFor(() => expect(changes(server)).toHaveLength(2));
    expect(changes(server)).toEqual([
      {
        kind: 'addItem',
        line: {
          description: 'Pan Lactal',
          code: null,
          quantityMilli: 1000,
          unit: 'unit',
          unitPriceCents: null,
          amountCents: 300_000,
          discounts: [],
        },
      },
      { kind: 'removeItem', index: 1 },
    ]);
  });

  it('un ítem sin importe no se guarda: lo dice y sigue lo de antes', async () => {
    await openPurchase(diarcoPurchase(), [422, { error: 'required' }]);
    await purchaseKit.editLine(0);
    await purchaseKit.type('Importe', '');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(frameKit.notice()).toBe('Falta un importe. Sigue lo de antes.'));
    expect(purchaseKit.items()[0]?.[3]).toBe('$ 13.158,75');
  });
});

describe('corregir los descuentos sobre la compra entera', () => {
  it('agregar, corregir y quitar mandan cada uno su cambio', async () => {
    const coupon = { name: 'Cupón', amountCents: 100_000 };
    const server = await openPurchase(diarcoPurchase({ purchaseDiscounts: [coupon] }), [
      ...saved({ purchaseDiscounts: [coupon] }),
    ]);
    expect(purchaseKit.purchaseDiscounts()).toEqual(['Cupón −$ 1.000,00']);
    await purchaseKit.press('Agregar');
    await purchaseKit.type('Nombre', 'Jubilados');
    await purchaseKit.type('Importe', '500');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(changes(server)).toHaveLength(1));
    await purchaseKit.editDiscount(0);
    await purchaseKit.type('Importe', '800');
    await purchaseKit.sheetPress('Listo');
    await waitFor(() => expect(changes(server)).toHaveLength(2));
    await purchaseKit.editDiscount(0);
    await purchaseKit.sheetPress('Quitar descuento');
    await waitFor(() => expect(changes(server)).toHaveLength(3));
    expect(changes(server)).toEqual([
      { kind: 'addPurchaseDiscount', discount: { name: 'Jubilados', amountCents: 50_000 } },
      { kind: 'purchaseDiscount', index: 0, discount: { name: 'Cupón', amountCents: 80_000 } },
      { kind: 'removePurchaseDiscount', index: 0 },
    ]);
  });
});

describe('cambiar el comercio', () => {
  it('purchases-E18: la lista trae los comercios con el de la compra tildado, sin «Comercio nuevo», y elegir otro lo manda', async () => {
    const stores = [
      { id: 's1', name: 'Diarco Barrio', taxId: '30607371799' },
      { id: 's2', name: 'Otro Mayorista', taxId: null },
    ];
    const server = await openPurchase(
      diarcoPurchase({ purchaseDiscounts: [] }),
      [...saved({ store: { name: 'Otro Mayorista', logo: null, initial: 'O', color: 1 } })],
      { 'GET /api/stores/choices': [200, { stores }] },
    );
    await purchaseKit.editFact('Comercio');
    await waitFor(() =>
      expect(purchaseKit.storeRows()).toEqual([
        ['Diarco Barrio', 'CUIT 30-60737179-9', 'elegido'],
        ['Otro Mayorista', 'Sin CUIT', null],
      ]),
    );
    expect(purchaseKit.sheetHas('Comercio nuevo, sin CUIT')).toBe(false);
    await purchaseKit.chooseStore('Otro Mayorista');
    await waitFor(() => expect(purchaseKit.facts()[0]).toEqual(['Comercio', 'Otro Mayorista']));
    expect(frameKit.notice()).toBe('Comercio cambiado');
    expect(changes(server)).toEqual([{ kind: 'store', storeId: 's2' }]);
  });
});
