// Lo que otros leen de las compras para sus cuentas (diseño de purchases, «La fachada»): el mes de la
// primera compra, los totales de un tramo de días y los ítems de un tramo de meses, cada uno en una
// consulta, sin una por fila (07 · R1.1, R2.2).
import type { PricedItem, PurchaseTotal } from '@super-tickets/shared/analysis';
import type { LocalDate, Month } from '@super-tickets/shared/time';
import { sql } from 'kysely';
import type { Db } from './data.ts';

// El mes de la primera compra, o nada si no hay ninguna.
export async function firstMonth(db: Db): Promise<Month | null> {
  const row = await db
    .selectFrom('purchases.purchases')
    .select(sql<string | null>`to_char(min(date), 'YYYY-MM')`.as('month'))
    .executeTakeFirstOrThrow();
  return row.month;
}

// Las compras de `from` a `to`, los dos incluidos, con su fecha y su total impreso.
export const totalsBetween = async (
  db: Db,
  from: LocalDate,
  to: LocalDate,
): Promise<PurchaseTotal[]> =>
  (
    await db
      .selectFrom('purchases.purchases')
      .select([sql<string>`to_char(date, 'YYYY-MM-DD')`.as('date'), 'total_cents'])
      .where('date', '>=', sql<Date>`${from}::date`)
      .where('date', '<=', sql<Date>`${to}::date`)
      .execute()
  ).map((row) => ({ date: row.date, totalCents: row.total_cents }));

// Los ítems de las compras de los meses de `from` a `to`, con su producto, su importe antes de los
// descuentos y su cantidad.
export const itemsBetween = async (db: Db, from: Month, to: Month): Promise<PricedItem[]> =>
  (
    await db
      .selectFrom('purchases.items')
      .innerJoin('purchases.purchases', 'purchases.purchases.id', 'purchases.items.purchase_id')
      .select([
        'product_id',
        sql<string>`to_char(date, 'YYYY-MM')`.as('month'),
        'amount_cents',
        'quantity_milli',
      ])
      .where('date', '>=', sql<Date>`${`${from}-01`}::date`)
      .where('date', '<', sql<Date>`(${`${to}-01`}::date + interval '1 month')`)
      .execute()
  ).map((row) => ({
    productId: row.product_id,
    month: row.month,
    amountCents: row.amount_cents,
    quantityMilli: row.quantity_milli,
  }));
