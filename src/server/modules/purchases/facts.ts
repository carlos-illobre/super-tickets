// Lo que otros leen de las compras para sus cuentas (diseño de purchases, «La fachada»): el mes de la
// primera compra y los totales de un tramo de días, en una consulta, sin una por fila (07 · R1.1).
import type { PurchaseTotal } from '@supermercado/shared/analysis';
import type { LocalDate, Month } from '@supermercado/shared/time';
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
