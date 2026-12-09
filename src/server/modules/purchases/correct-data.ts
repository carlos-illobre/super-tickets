// Las consultas de corregir una compra (diseño de purchases, «Corregir»): lo que se puede corregir,
// leído con la transacción y con un candado de la fila, y volver a escribirlo con la versión nueva.
import { sql } from 'kysely';
import type { Db } from './data.ts';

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
};

// La compra, trabada hasta el fin de la transacción: dos cambios a la vez no se pisan.
export async function editableOf(db: Db, id: string): Promise<Editable | undefined> {
  const row = await db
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
  if (row === undefined) return undefined;
  return {
    version: row.version,
    storeId: row.store_id,
    branchId: row.branch_id,
    tradeName: row.trade_name,
    date: row.date,
    time: row.time,
    receiptNumber: row.receipt_number,
    totalCents: row.total_cents,
  };
}

export async function rewritePurchase(db: Db, id: string, next: Editable) {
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
      version: next.version + 1,
    })
    .where('id', '=', id)
    .execute();
}
