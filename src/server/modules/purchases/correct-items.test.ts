// Corregir los ítems, los descuentos y el comercio de una compra (04 · R4.1–R4.3; E08, E10, E16, E18):
// cada cambio vuelve a hacer los controles, vuelve a unir el ítem con su producto si cambió lo que lo
// reconoce y devuelve el inverso, que deja todo como estaba.
import type { ChangeLine, PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import { describe, expect, it } from 'vitest';
import { diarcoRead, editing, savedPurchase as saved } from '../../testing/purchases.ts';

type Item = PurchaseDetail['items'][number];
const lineOf = (item: Item, change: Partial<ChangeLine> = {}): ChangeLine => ({
  description: item.description,
  code: item.code,
  quantityMilli: item.quantityMilli,
  unit: item.unit,
  unitPriceCents: item.unitPriceCents,
  amountCents: item.amountCents,
  discounts: item.discounts,
  ...change,
});

const otherStore = (read = diarcoRead()) => ({
  ...read,
  store: { tradeName: 'Otro Mayorista', taxId: '30-71234567-1' },
  receiptNumber: '0001-00000001',
});

describe('corregir los ítems de una compra', () => {
  it('purchases-E08: la leche de 3 a 2 queda marcada porque 2 × $ 2.597,87 no da $ 7.793,61; «Deshacer» la vuelve', async () => {
    const { correct, detail } = await saved();
    const milk = (await detail()).items[3] as Item;
    const fixed = await correct({
      kind: 'item',
      index: 3,
      line: lineOf(milk, { quantityMilli: 2000 }),
    });
    expect(fixed.purchase?.items[3]).toMatchObject({ quantityMilli: 2000, flagged: true });
    expect(fixed.purchase?.items[3]?.productId).toBe(milk.productId);
    expect(fixed.undo).toEqual({
      kind: 'item',
      index: 3,
      line: lineOf(milk),
      productId: milk.productId,
    });
    const undone = await correct(fixed.undo);
    expect(undone.purchase?.items[3]).toEqual(milk);
  });

  it('purchases-E10: corregir el código mal leído pasa el ítem al producto de la Coca Cola', async () => {
    const tools = await saved();
    const coca = (await tools.detail()).items[2] as Item;
    const read = diarcoRead();
    const misread = {
      ...read,
      receiptNumber: '02809-00202999',
      lines: read.lines.map((line) =>
        line.code === '7790895000997' ? { ...line, code: '7790895000991' } : line,
      ),
    };
    const { purchaseId } = (await tools.save(misread)) as { purchaseId: string };
    const other = editing(tools, purchaseId);
    const wrong = (await other.detail()).items[2] as Item;
    expect(wrong.productId).not.toBe(coca.productId);
    const fixed = await other.correct({
      kind: 'item',
      index: 2,
      line: lineOf(wrong, { code: '7790895000997' }),
    });
    expect(fixed.purchase?.items[2]?.productId).toBe(coca.productId);
    expect(fixed.purchase?.items[2]?.productName).toBe(coca.productName);
    // «Deshacer» la vuelve al producto de antes.
    expect((await other.correct(fixed.undo)).purchase?.items[2]?.productId).toBe(wrong.productId);
  });

  it('purchases-E16: corregir el precio y el importe de la leche cambia lo pagado y los importes', async () => {
    const { correct, detail } = await saved();
    const before = await detail();
    const milk = before.items[3] as Item;
    const fixed = await correct({
      kind: 'item',
      index: 3,
      line: lineOf(milk, { unitPriceCents: 249_787, amountCents: 749_361 }),
    });
    expect(fixed.purchase?.items[3]).toMatchObject({ unitPriceCents: 249_787, flagged: false });
    expect(fixed.purchase?.linesTotalCents).toBe(before.linesTotalCents - 30_000);
    expect(fixed.purchase?.notBalancedByCents).toBe(30_000);
  });

  it('agregar y quitar un ítem, con «Deshacer»; un descuento del ítem se corrige adentro', async () => {
    const { correct, detail } = await saved();
    const before = await detail();
    const added = await correct({
      kind: 'addItem',
      line: {
        description: 'Pan Lactal',
        code: null,
        quantityMilli: 1000,
        unit: 'unit',
        unitPriceCents: 300_000,
        amountCents: 300_000,
        discounts: [{ name: 'Promo', amountCents: 30_000 }],
      },
    });
    expect(added.purchase?.items.at(-1)).toMatchObject({
      productName: 'Pan Lactal',
      paidCents: 270_000,
    });
    expect(added.undo).toEqual({ kind: 'removeItem', index: 5 });
    expect((await correct(added.undo)).purchase?.items).toEqual(before.items);
    const removed = await correct({ kind: 'removeItem', index: 1 });
    expect(removed.purchase?.items.map((item) => item.code)).not.toContain('17637');
    // El bife vuelve en su lugar, juntado de dos renglones: no queda marcado.
    const back = await correct(removed.undo);
    expect(back.purchase?.items).toEqual(before.items);
  });

  it('un ítem sin importe o con un descuento sin importe no se guarda; uno que no está, tampoco', async () => {
    const { correct, detail } = await saved();
    const cacao = (await detail()).items[0] as Item;
    expect(
      await correct({ kind: 'item', index: 0, line: lineOf(cacao, { amountCents: null }) }),
    ).toEqual({ status: 422, error: 'required' });
    const noAmount = [{ name: 'Promo', amountCents: null }];
    expect(
      await correct({ kind: 'item', index: 0, line: lineOf(cacao, { discounts: noAmount }) }),
    ).toEqual({ status: 422, error: 'required' });
    expect(await correct({ kind: 'removeItem', index: 9 })).toEqual({
      status: 422,
      error: 'bad-index',
    });
  });
});

describe('corregir los descuentos sobre la compra entera', () => {
  it('agregar, corregir y quitar, cada uno con «Deshacer»', async () => {
    const { correct } = await saved();
    const added = await correct({
      kind: 'addPurchaseDiscount',
      discount: { name: 'Cupón', amountCents: 100_000 },
    });
    expect(added.purchase?.purchaseDiscounts).toEqual([{ name: 'Cupón', amountCents: 100_000 }]);
    expect(added.purchase?.notBalancedByCents).toBe(100_000);
    const fixed = await correct({
      kind: 'purchaseDiscount',
      index: 0,
      discount: { name: 'Cupón', amountCents: 50_000 },
    });
    expect(fixed.undo).toEqual({
      kind: 'purchaseDiscount',
      index: 0,
      discount: { name: 'Cupón', amountCents: 100_000 },
    });
    const removed = await correct({ kind: 'removePurchaseDiscount', index: 0 });
    expect(removed.purchase?.purchaseDiscounts).toEqual([]);
    expect(removed.purchase?.notBalancedByCents).toBeNull();
    expect((await correct(removed.undo)).purchase?.purchaseDiscounts).toEqual([
      { name: 'Cupón', amountCents: 50_000 },
    ]);
    expect((await correct(added.undo)).status).toBe(200);
    expect(
      await correct({ kind: 'addPurchaseDiscount', discount: { name: null, amountCents: null } }),
    ).toEqual({ status: 422, error: 'required' });
  });
});

describe('cambiar el comercio de una compra', () => {
  it('purchases-E18: el bife pasa al producto de Diarco con su código, la leche sigue en el suyo y la compra pasa a la sucursal 383 de Diarco', async () => {
    const tools = await saved();
    const diarco = await tools.detail();
    const { purchaseId } = (await tools.save(otherStore())) as { purchaseId: string };
    const wrong = editing(tools, purchaseId);
    const before = await wrong.detail();
    expect(before.items[1]?.productId).not.toBe(diarco.items[1]?.productId);
    const fixed = await wrong.correct({ kind: 'store', storeId: diarco.storeId });
    expect(fixed.purchase?.store.name).toBe('Diarco Barrio');
    expect(fixed.purchase?.branch).toBe('383 · Av. San Martín 546');
    expect(fixed.purchase?.items.map((item) => item.productId)).toEqual(
      diarco.items.map((item) => item.productId),
    );
    const undone = await wrong.correct(fixed.undo);
    expect(undone.purchase?.store.name).toBe('Otro Mayorista');
    expect(undone.purchase?.items).toEqual(before.items);
  });

  it('sin esa sucursal en el comercio nuevo, la crea igual; sin sucursal, sigue sin', async () => {
    const tools = await saved();
    const { storeId } = await tools.detail();
    const read = otherStore();
    const branch999 = (await tools.save({ ...read, branch: { number: '999', address: null } })) as {
      purchaseId: string;
    };
    const fixed = await editing(tools, branch999.purchaseId).correct({ kind: 'store', storeId });
    expect(fixed.purchase?.branch).toBe('999');
    const none = (await tools.save({
      ...read,
      receiptNumber: '0001-00000002',
      branch: { number: null, address: null },
    })) as { purchaseId: string };
    const moved = await editing(tools, none.purchaseId).correct({ kind: 'store', storeId });
    expect(moved.purchase?.branch).toBeNull();
  });

  it('un comercio que no existe no se elige; un «Deshacer» que no coincide con los ítems, tampoco', async () => {
    const { correct, detail } = await saved();
    const { storeId } = await detail();
    expect(
      await correct({ kind: 'store', storeId: '00000000-0000-4000-8000-000000000000' }),
    ).toEqual({ status: 422, error: 'not-found' });
    expect(
      await correct({
        kind: 'restoreStore',
        storeId,
        branchId: null,
        tradeName: null,
        productIds: [],
      }),
    ).toEqual({ status: 422, error: 'bad-index' });
  });
});
