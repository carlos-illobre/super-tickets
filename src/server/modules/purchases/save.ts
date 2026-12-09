// Guardar una compra leída (diseño de purchases, «La fachada»): con el candado de guardar, busca o
// crea el comercio y la sucursal, se fija si es repetida (03 · R5.1), une cada ítem con su producto
// y escribe todo con la transacción que abrió el bus de eventos.
import { type Clock, newId } from '@carlos-illobre/server-kit';
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import type { ReceiptItem } from '@supermercado/shared/receipt';
import type { Transaction } from 'kysely';
import type { Products } from '../products/index.ts';
import type { Settings } from '../settings/index.ts';
import { chainOf, type Stores } from '../stores/index.ts';
import { editableOf } from './correct-data.ts';
import { type Db, deletePurchase, findDuplicate, insertPurchase, lockSaving } from './data.ts';
import { markLeftovers } from './orphans.ts';
import { itemDiscounts, notBalancedBy, purchaseOf } from './rules.ts';

export type SaveInput = {
  // Una compra leída que cierra: con comercio, fecha y total.
  read: ReadPurchase;
  readingId: string | null;
  // El comercio elegido en la revisión (05 · R1.4), si se eligió.
  storeId: string | null;
  // La compra repetida que reemplaza (03 · R5.4): se borra después de guardar esta.
  replaces: string | null;
  // Las copias chicas, armadas antes de abrir la transacción.
  copies: Uint8Array[];
};

// Lo que dice el aviso «Guardada…» (03 · R2.3).
export type SavedSummary = {
  storeName: string;
  date: string;
  totalCents: number;
  productCount: number;
  notBalancedByCents: number | null;
};

export type SaveDeps = { stores: Stores; products: Products; settings: Settings; clock: Clock };

// Lo encontró el candado: se deshace todo lo que se había escrito.
export class Duplicate extends Error {
  readonly purchaseId: string;
  constructor(purchaseId: string) {
    super('repetido');
    this.purchaseId = purchaseId;
  }
}

const storeInput = (read: ReadPurchase, storeId: string | null) => ({
  storeId,
  taxId: read.store.taxId,
  tradeName: read.store.tradeName,
  branchNumber: read.branch.number,
  branchAddress: read.branch.address,
});

const itemRecords = (items: ReceiptItem[], productIds: string[], clock: Clock) =>
  items.map((item, index) => ({
    ...item,
    id: newId(clock),
    productId: productIds[index] as string,
    amountCents: item.amountCents as number,
    discounts: itemDiscounts(item),
  }));

async function replace(trx: Transaction<unknown>, id: string, deps: SaveDeps) {
  const db = trx as unknown as Db;
  const before = await editableOf(db, id);
  if (before === undefined) return false;
  await deletePurchase(db, id);
  await markLeftovers(trx, before, null, deps);
  return true;
}

export async function writePurchase(trx: Transaction<unknown>, input: SaveInput, deps: SaveDeps) {
  const db = trx as unknown as Db;
  const { read } = input;
  await lockSaving(db);
  const checked = purchaseOf(read, deps.settings.balanceToleranceCents());
  const { storeId, branchId } = await deps.stores.resolve(
    storeInput(read, input.storeId ?? null),
    trx,
  );
  const key = {
    storeId,
    receiptNumber: read.receiptNumber,
    date: read.date as string,
    time: read.time,
    totalCents: read.totalCents as number,
  };
  const duplicate = await findDuplicate(db, { ...key, except: input.replaces });
  if (duplicate !== undefined) throw new Duplicate(duplicate);
  const productIds = await deps.products.resolveMany(checked.items, storeId, trx);
  const id = newId(deps.clock);
  await insertPurchase(db, {
    ...key,
    id,
    branchId,
    tradeName: read.store.tradeName,
    unitCount: read.unitCount,
    linesTotalCents: checked.balance.linesTotalCents,
    discountsTotalCents: checked.balance.discountsTotalCents,
    createdAt: deps.clock.now(),
    items: itemRecords(checked.items, productIds, deps.clock),
    purchaseDiscounts: checked.purchaseDiscounts,
    copies: input.copies,
  });
  // Primero la nueva y después la anterior: lo que comparten sigue con compras; lo demás se marca.
  const replaced = input.replaces !== null && (await replace(trx, input.replaces, deps));
  const store = (await deps.stores.summaries([storeId], trx)).get(storeId);
  const summary: SavedSummary = {
    storeName: chainOf(store as NonNullable<typeof store>, read.store.tradeName).name,
    date: key.date,
    totalCents: key.totalCents,
    productCount: checked.items.length,
    notBalancedByCents: notBalancedBy(checked.balance),
  };
  return { purchaseId: id, summary, replaced: replaced ? input.replaces : null };
}
