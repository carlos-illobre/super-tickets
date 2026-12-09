// Corregir una compra guardada (04 · R4; diseño de purchases, «Corregir»): con la versión que vio
// Carlos, aplica un cambio, vuelve a escribir lo que cambió con los totales guardados de nuevo y
// devuelve el cambio inverso para «Deshacer». Las marcas («no cierra», el renglón que no da) no se
// guardan: el detalle las vuelve a calcular con la tolerancia vigente (R4.2).
import { Refused } from '@carlos-illobre/server-kit';
import type { PurchaseChange } from '@supermercado/shared/contracts/purchases';
import { monthOf } from '@supermercado/shared/time';
import type { Transaction } from 'kysely';
import type { Stores } from '../stores/index.ts';
import { type Db, type Editable, editableOf, rewritePurchase } from './correct-data.ts';

type Applied = { next: Editable; undo: PurchaseChange };
export type CorrectDeps = { stores: Stores };

// Lo que no se puede dejar vacío (R4.7): el dato queda como estaba.
function required<T>(value: T | null): T {
  if (value === null) throw new Refused(422, 'required');
  return value;
}

async function applied(
  state: Editable,
  change: PurchaseChange,
  trx: Transaction<unknown>,
  { stores }: CorrectDeps,
): Promise<Applied> {
  switch (change.kind) {
    case 'date':
      return {
        next: { ...state, date: required(change.value) },
        undo: { kind: 'date', value: state.date },
      };
    case 'time':
      return { next: { ...state, time: change.value }, undo: { kind: 'time', value: state.time } };
    case 'receiptNumber':
      return {
        next: { ...state, receiptNumber: change.value },
        undo: { kind: 'receiptNumber', value: state.receiptNumber },
      };
    case 'total':
      return {
        next: { ...state, totalCents: required(change.value) },
        undo: { kind: 'total', value: state.totalCents },
      };
    case 'branch': {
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
      return {
        next: { ...state, branchId },
        undo: { kind: 'restoreBranch', branchId: state.branchId },
      };
    }
    case 'restoreBranch':
      return {
        next: { ...state, branchId: change.branchId },
        undo: { kind: 'restoreBranch', branchId: state.branchId },
      };
  }
}

export type Corrected = {
  undo: PurchaseChange;
  // Los meses que tocó el cambio: el de antes y el de ahora (R4.4).
  months: string[];
};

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
  const { next, undo } = await applied(state, change, trx, deps);
  await rewritePurchase(db, id, next);
  return { undo, months: [...new Set([monthOf(state.date), monthOf(next.date)])] };
}
