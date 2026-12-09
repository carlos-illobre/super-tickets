// Lo que `products` lee de las compras por su puerto (diseño de purchases, «La fachada»; arquitectura,
// «Lo que products y stores necesitan de las compras»): cuántas veces se compró cada producto, su
// último precio, sus comercios y su última compra (06 · R4.2, R4.3), en una consulta.
import { sql } from 'kysely';
import type { Db } from './data.ts';

export type ProductStats = {
  productId: string;
  purchaseCount: number;
  // La última compra, para ordenar: `YYYY-MM-DD HH:mm` y cuándo se guardó.
  lastBought: string;
  lastUnitPriceCents: number | null;
  storeIds: string[];
};

// De la más nueva a la más vieja: la fecha, la hora (sin hora, antes) y cuándo se guardó.
const newestFirst = sql`date desc, time desc nulls last, created_at desc`;

// Las de esos productos o, sin ids, las de todos.
export async function productStats(db: Db, ids: readonly string[] | null): Promise<ProductStats[]> {
  if (ids?.length === 0) return [];
  const rows = await db
    .selectFrom('purchases.items')
    .innerJoin('purchases.purchases', 'purchases.purchases.id', 'purchases.items.purchase_id')
    .select([
      'product_id',
      sql<number>`count(distinct purchase_id)::int`.as('purchase_count'),
      sql<string>`max(to_char(date, 'YYYY-MM-DD') || ' ' || coalesce(time::text, '') || ' ' || to_char(created_at, 'YYYY-MM-DD HH24:MI:SS.US'))`.as(
        'last_bought',
      ),
      sql<
        number | null
      >`(array_agg(unit_price_cents order by ${newestFirst}) filter (where unit_price_cents is not null))[1]`.as(
        'last_price',
      ),
      sql<string[]>`array_agg(distinct store_id::text)`.as('store_ids'),
    ])
    .$if(ids !== null, (q) => q.where('product_id', 'in', ids as string[]))
    .groupBy('product_id')
    .execute();
  return rows.map((row) => ({
    productId: row.product_id,
    purchaseCount: row.purchase_count,
    lastBought: row.last_bought,
    lastUnitPriceCents: row.last_price,
    storeIds: row.store_ids,
  }));
}
