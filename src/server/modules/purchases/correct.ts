// Corregir una compra guardada (04 · R4; diseño de purchases, «Corregir»): con la versión que vio
// Carlos, aplica un cambio, vuelve a escribir lo que cambió con los totales guardados de nuevo y
// devuelve el cambio inverso para «Deshacer». Las marcas («no cierra», el renglón que no da) no se
// guarda: el detalle las vuelve a calcular con la tolerancia vigente (R4.2).
import { Refused } from '@carlos-illobre/server-kit';
import type { PurchaseChange } from '@super-tickets/shared/contracts/purchases';
import { monthOf } from '@super-tickets/shared/time';
import type { Transaction } from 'kysely';
import { type Db, type Editable, editableOf, rewritePurchase } from './correct-data.ts';
import {
  type Applied,
  appliedToItems,
  type ItemDeps,
  isItemChange,
  required,
} from './correct-items.ts';
import { markLeftovers, reclaimUsed } from './orphans.ts';

export type CorrectDeps = ItemDeps;

// Los datos sueltos: no tocan los ítems.
async function appliedToFields(
  state: Editable,
  change: Exclude<PurchaseChange, { kind: Parameters<typeof appliedToItems>[1]['kind'] }>,
  trx: Transaction<unknown>,
  { stores }: CorrectDeps,
): Promise<Applied> {
  const fields = (next: Partial<Editable>, undo: PurchaseChange) => ({
    next: { ...state, ...next },
    undo,
    itemsChanged: false,
  });
  if (change.kind === 'date')
    return fields({ date: required(change.value) }, { kind: 'date', value: state.date });
  if (change.kind === 'time')
    return fields({ time: change.value }, { kind: 'time', value: state.time });
  if (change.kind === 'receiptNumber')
    return fields(
      { receiptNumber: change.value },
      { kind: 'receiptNumber', value: state.receiptNumber },
    );
  if (change.kind === 'total')
    return fields(
      { totalCents: required(change.value) },
      { kind: 'total', value: state.totalCents },
    );
  const undo: PurchaseChange = { kind: 'restoreBranch', branchId: state.branchId };
  if (change.kind === 'restoreBranch') return fields({ branchId: change.branchId }, undo);
  // La sucursal del comercio que coincide, o una nueva (05 · R2.2); vacía, «sin sucursal».
  const { branchId } = await stores.resolve(
    {
      storeId: state.storeId,
      taxId: null,
      tradeName: null,
      branchNumber: change.number,
      branchAddress: change.address,
    },
    trx,
  );
  return fields({ branchId }, undo);
}

export type Corrected = {
  undo: PurchaseChange;
  // Los meses y los productos que tocó el cambio: los de antes y los de ahora (R4.4, R4.6).
  months: string[];
  productIds: string[];
};

const unique = (values: string[]) => [...new Set(values)];

// Con la versión vieja, 409; si la compra no está, 404.
export async function correctPurchase(
  trx: Transaction<unknown>,
  id: string,
  version: number,
  change: PurchaseChange,
  deps: CorrectDeps,
): Promise<Corrected> {
  const db = trx as unknown as Db;
  const state = await editableOf(db, id);
  if (state === undefined) throw new Refused(404, 'not-found');
  if (state.version !== version) throw new Refused(409, 'stale');
  const { next, undo, itemsChanged } = isItemChange(change)
    ? await appliedToItems(state, change, { ...deps, trx })
    : await appliedToFields(state, change, trx, deps);
  await rewritePurchase(db, id, next, itemsChanged);
  await reclaimUsed(trx, state, next, deps);
  await markLeftovers(trx, state, next, deps);
  const productIds = (editable: Editable) => editable.items.map((item) => item.productId);
  return {
    undo,
    months: unique([monthOf(state.date), monthOf(next.date)]),
    productIds: itemsChanged ? unique([...productIds(state), ...productIds(next)]) : [],
  };
}
