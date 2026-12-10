// Las consultas de corregir una compra (diseño de purchases, «Corregir»): lo que se puede corregir,
// leído con la transacción y con un candado de la fila, y volver a escribirlo con la versión nueva y
// los totales guardados de nuevo.
import { balanceOf } from '@super-tickets/shared/receipt';
import { sql } from 'kysely';
import {
  type Db,
  type DiscountRow,
  type ItemRecord,
  insertItems,
  insertPurchaseDiscounts,
  itemsOf,
} from './data.ts';

export type { Db } from './data.ts';

export type Editable = {
  version: number;
  storeId: string;
  branchId: string | null;
  tradeName: string | null;
  date: string;
  time: string | null;
  receiptNumber: string | null;
  totalCents: number;
  items: ItemRecord[];
  purchaseDiscounts: DiscountRow[];
};

export type ItemRows = Awaited<ReturnType<typeof itemsOf>>;

// Los ítems leídos, cada uno con sus descuentos.
export const itemRecordsOf = ([items, itemDiscounts]: ItemRows): ItemRecord[] =>
  items.map((item) => ({
    id: item.id,
    productId: item.product_id,
    description: item.description,
    code: item.code,
    codeKind: item.code_kind as ItemRecord['codeKind'],
    quantityMilli: item.quantity_milli,
    unit: item.unit as ItemRecord['unit'],
    unitPriceCents: item.unit_price_cents,
    amountCents: item.amount_cents,
    mergedLineCount: item.merged_line_count,
    discounts: itemDiscounts
      .filter((discount) => discount.item_id === item.id)
      .map((discount) => ({ name: discount.name, amountCents: discount.amount_cents })),
  }));

export const discountRowsOf = ([, , discounts]: ItemRows): DiscountRow[] =>
  discounts.map((discount) => ({ name: discount.name, amountCents: discount.amount_cents }));

const purchaseOf = (db: Db, id: string) =>
  db
    .selectFrom('purchases.purchases')
    .select([
      'version',
      'store_id',
      'branch_id',
      'trade_name',
      sql<string>`to_char(date, 'YYYY-MM-DD')`.as('date'),
      'time',
      'receipt_number',
      'total_cents',
    ])
    .where('id', '=', id)
    .forUpdate()
    .executeTakeFirst();

// La compra, trabada hasta el fin de la transacción: dos cambios a la vez no se pisan.
export async function editableOf(db: Db, id: string): Promise<Editable | undefined> {
  const row = await purchaseOf(db, id);
  if (row === undefined) return undefined;
  const rows = await itemsOf(db, id);
  return {
    version: row.version,
    storeId: row.store_id,
    branchId: row.branch_id,
    tradeName: row.trade_name,
    date: row.date,
    time: row.time,
    receiptNumber: row.receipt_number,
    totalCents: row.total_cents,
    items: itemRecordsOf(rows),
    purchaseDiscounts: discountRowsOf(rows),
  };
}

// Los ítems y los descuentos se vuelven a escribir enteros, en su orden, solo si cambiaron.
export async function rewritePurchase(db: Db, id: string, next: Editable, itemsChanged: boolean) {
  const balance = balanceOf(next.items, next.purchaseDiscounts, next.totalCents, 0);
  await db
    .updateTable('purchases.purchases')
    .set({
      store_id: next.storeId,
      branch_id: next.branchId,
      trade_name: next.tradeName,
      date: next.date,
      time: next.time,
      receipt_number: next.receiptNumber,
      total_cents: next.totalCents,
      lines_total_cents: balance.linesTotalCents,
      discounts_total_cents: balance.discountsTotalCents,
      version: next.version + 1,
    })
    .where('id', '=', id)
    .execute();
  if (!itemsChanged) return;
  await db.deleteFrom('purchases.items').where('purchase_id', '=', id).execute();
  await db.deleteFrom('purchases.purchase_discounts').where('purchase_id', '=', id).execute();
  await insertItems(db, id, next.items);
  await insertPurchaseDiscounts(db, id, next.purchaseDiscounts);
}
