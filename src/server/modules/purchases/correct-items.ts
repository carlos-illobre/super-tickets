// Corregir los ítems, los descuentos y el comercio de una compra (04 · R4.1, R4.3), sin la base: cada
// cambio deja la compra nueva y su inverso, para «Deshacer». Cambiar el código o la descripción de un
// ítem lo vuelve a unir con su producto; cambiar el comercio vuelve a unir los ítems sin código de
// barras (06 · R1.2, R1.3) y pasa la compra a la sucursal que coincide del comercio nuevo (05 · R2.2).
import { type Clock, newId, Refused } from '@carlos-illobre/server-kit';
import { classifyCode } from '@super-tickets/shared/barcode';
import type { ChangeLine, PurchaseChange } from '@super-tickets/shared/contracts/purchases';
import type { Transaction } from 'kysely';
import type { Products } from '../products/index.ts';
import type { Stores } from '../stores/index.ts';
import type { Editable } from './correct-data.ts';
import type { ItemRecord } from './data.ts';

export type Applied = { next: Editable; undo: PurchaseChange; itemsChanged: boolean };
export type ItemDeps = { stores: Stores; products: Products; clock: Clock };
type Ctx = ItemDeps & { trx: Transaction<unknown> };
type Change<K extends PurchaseChange['kind']> = Extract<PurchaseChange, { kind: K }>;

// Lo que no se puede dejar vacío (R4.7): el dato queda como estaba.
export function required<T>(value: T | null): T {
  if (value === null) throw new Refused(422, 'required');
  return value;
}

function at<T>(list: readonly T[], index: number): T {
  if (index >= list.length) throw new Refused(422, 'bad-index');
  return list[index] as T;
}

const lineOf = (item: ItemRecord): ChangeLine => ({
  description: item.description,
  code: item.code,
  quantityMilli: item.quantityMilli,
  unit: item.unit,
  unitPriceCents: item.unitPriceCents,
  amountCents: item.amountCents,
  discounts: item.discounts,
});

const productInput = (item: Pick<ItemRecord, 'code' | 'description' | 'unit'>) => ({
  code: item.code,
  description: item.description,
  cleanName: null,
  unit: item.unit,
});

// El producto del ítem: el que dice «Deshacer», el de antes si no cambió lo que lo reconoce, o el
// que corresponde ahora (06 · R1).
async function productOf(
  line: ChangeLine,
  known: { productId?: string | undefined; before?: ItemRecord | undefined },
  storeId: string,
  { products, trx }: Ctx,
) {
  if (known.productId !== undefined) return known.productId;
  const { before } = known;
  if (before && before.code === line.code && before.description === line.description)
    return before.productId;
  const [id] = await products.resolveMany([productInput(line)], storeId, trx);
  return id as string;
}

const itemOf = (line: ChangeLine, productId: string, mergedLineCount: number, clock: Clock) => ({
  id: newId(clock),
  productId,
  description: line.description,
  code: line.code,
  codeKind: line.code === null ? null : classifyCode(line.code).kind,
  quantityMilli: line.quantityMilli,
  unit: line.unit,
  unitPriceCents: line.unitPriceCents,
  amountCents: required(line.amountCents),
  mergedLineCount,
  discounts: line.discounts.map((discount) => ({
    name: discount.name,
    amountCents: required(discount.amountCents),
  })),
});

const replaced = <T>(list: readonly T[], index: number, value: T) =>
  list.map((each, position) => (position === index ? value : each));
const inserted = <T>(list: readonly T[], index: number, value: T) => [
  ...list.slice(0, index),
  value,
  ...list.slice(index),
];
const removed = <T>(list: readonly T[], index: number) =>
  list.filter((_, position) => position !== index);

async function item(state: Editable, change: Change<'item'>, ctx: Ctx): Promise<Applied> {
  const before = at(state.items, change.index);
  const productId = await productOf(change.line, { ...change, before }, state.storeId, ctx);
  const next = itemOf(change.line, productId, before.mergedLineCount, ctx.clock);
  return {
    next: { ...state, items: replaced(state.items, change.index, next) },
    undo: { kind: 'item', index: change.index, line: lineOf(before), productId: before.productId },
    itemsChanged: true,
  };
}

async function addItem(state: Editable, change: Change<'addItem'>, ctx: Ctx): Promise<Applied> {
  const index = Math.min(change.index ?? state.items.length, state.items.length);
  const productId = await productOf(change.line, change, state.storeId, ctx);
  const next = itemOf(change.line, productId, change.mergedLineCount ?? 1, ctx.clock);
  return {
    next: { ...state, items: inserted(state.items, index, next) },
    undo: { kind: 'removeItem', index },
    itemsChanged: true,
  };
}

function removeItem(state: Editable, { index }: Change<'removeItem'>): Applied {
  const before = at(state.items, index);
  return {
    next: { ...state, items: removed(state.items, index) },
    undo: {
      kind: 'addItem',
      index,
      line: lineOf(before),
      productId: before.productId,
      mergedLineCount: before.mergedLineCount,
    },
    itemsChanged: true,
  };
}

const discountOf = (discount: Change<'purchaseDiscount'>['discount']) => ({
  name: discount.name,
  amountCents: required(discount.amountCents),
});

function purchaseDiscount(state: Editable, change: Change<'purchaseDiscount'>): Applied {
  const before = at(state.purchaseDiscounts, change.index);
  const list = replaced(state.purchaseDiscounts, change.index, discountOf(change.discount));
  return {
    next: { ...state, purchaseDiscounts: list },
    undo: { kind: 'purchaseDiscount', index: change.index, discount: before },
    itemsChanged: true,
  };
}

function addPurchaseDiscount(state: Editable, change: Change<'addPurchaseDiscount'>): Applied {
  const { length } = state.purchaseDiscounts;
  const index = Math.min(change.index ?? length, length);
  const list = inserted(state.purchaseDiscounts, index, discountOf(change.discount));
  return {
    next: { ...state, purchaseDiscounts: list },
    undo: { kind: 'removePurchaseDiscount', index },
    itemsChanged: true,
  };
}

function removePurchaseDiscount(state: Editable, { index }: Change<'removePurchaseDiscount'>) {
  const before = at(state.purchaseDiscounts, index);
  return {
    next: { ...state, purchaseDiscounts: removed(state.purchaseDiscounts, index) },
    undo: { kind: 'addPurchaseDiscount', index, discount: before },
    itemsChanged: true,
  } satisfies Applied;
}

const restoreStoreOf = (state: Editable): Change<'restoreStore'> => ({
  kind: 'restoreStore',
  storeId: state.storeId,
  branchId: state.branchId,
  tradeName: state.tradeName,
  productIds: state.items.map((each) => each.productId),
});

async function store(state: Editable, { storeId }: Change<'store'>, ctx: Ctx): Promise<Applied> {
  const { stores, products, trx } = ctx;
  if (!(await stores.summaries([storeId], trx)).has(storeId)) throw new Refused(422, 'not-found');
  const branchId =
    state.branchId === null ? null : await stores.branchIn(state.branchId, storeId, trx);
  const relinked = state.items.filter((each) => each.codeKind !== 'barcode');
  const ids = await products.resolveMany(relinked.map(productInput), storeId, trx);
  const items = state.items.map((each) =>
    each.codeKind === 'barcode' ? each : { ...each, productId: ids.shift() as string },
  );
  return {
    next: { ...state, storeId, branchId, tradeName: null, items },
    undo: restoreStoreOf(state),
    itemsChanged: true,
  };
}

function restoreStore(state: Editable, change: Change<'restoreStore'>): Applied {
  if (change.productIds.length !== state.items.length) throw new Refused(422, 'bad-index');
  const { storeId, branchId, tradeName, productIds } = change;
  const items = state.items.map((each, index) => ({
    ...each,
    productId: productIds[index] as string,
  }));
  return {
    next: { ...state, storeId, branchId, tradeName, items },
    undo: restoreStoreOf(state),
    itemsChanged: true,
  };
}

type ItemKind = Exclude<
  PurchaseChange['kind'],
  'date' | 'time' | 'receiptNumber' | 'total' | 'branch' | 'restoreBranch'
>;

const handlers: {
  [K in ItemKind]: (state: Editable, change: Change<K>, ctx: Ctx) => Applied | Promise<Applied>;
} = {
  item,
  addItem,
  removeItem,
  purchaseDiscount,
  addPurchaseDiscount,
  removePurchaseDiscount,
  store,
  restoreStore,
};

export const isItemChange = (change: PurchaseChange): change is Change<ItemKind> =>
  change.kind in handlers;

export const appliedToItems = (state: Editable, change: Change<ItemKind>, ctx: Ctx) =>
  (
    handlers[change.kind] as (
      state: Editable,
      change: Change<ItemKind>,
      ctx: Ctx,
    ) => Promise<Applied>
  )(state, change, ctx);
