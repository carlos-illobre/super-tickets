// Lo que `stores` lee de las compras por su puerto (diseño de purchases, «La fachada»; arquitectura,
// «Lo que products y stores necesitan de las compras»): cuántas compras tiene cada comercio, la
// última y las cadenas de sus tickets (05 · pantalla 1, R1.7), y lo mismo de cada sucursal de un
// comercio, con las que no tienen sucursal (pantalla 2). Cada uno en una consulta.
import { sql } from 'kysely';
import type { BranchStats, StoreStats } from '../stores/index.ts';
import type { Db } from './data.ts';

const lastDate = sql<string>`to_char(max(date), 'YYYY-MM-DD')`;

export async function storeStats(db: Db, ids: readonly string[] | null): Promise<StoreStats[]> {
  const rows = await db
    .selectFrom('purchases.purchases')
    .select([
      'store_id',
      sql<number>`count(*)::int`.as('purchase_count'),
      lastDate.as('last_date'),
      sql<(string | null)[]>`array_agg(distinct trade_name)`.as('trade_names'),
    ])
    .$if(ids !== null, (q) => q.where('store_id', 'in', ids as string[]))
    .groupBy('store_id')
    .execute();
  return rows.map((row) => ({
    storeId: row.store_id,
    purchaseCount: row.purchase_count,
    lastPurchaseDate: row.last_date,
    tradeNames: row.trade_names,
  }));
}

export async function branchStats(db: Db, storeId: string): Promise<BranchStats> {
  const rows = await db
    .selectFrom('purchases.purchases')
    .select([
      'branch_id',
      sql<number>`count(*)::int`.as('purchase_count'),
      lastDate.as('last_date'),
    ])
    .where('store_id', '=', storeId)
    .groupBy('branch_id')
    .execute();
  const without = rows.find((row) => row.branch_id === null);
  return {
    branches: rows.flatMap((row) =>
      row.branch_id === null
        ? []
        : [
            {
              branchId: row.branch_id,
              purchaseCount: row.purchase_count,
              lastPurchaseDate: row.last_date,
            },
          ],
    ),
    withoutBranchCount: without?.purchase_count ?? 0,
  };
}

// Al unir dos sucursales, las compras de una pasan a la otra (05 · R2.5).
export async function moveBranch(db: Db, fromBranchId: string, toBranchId: string) {
  await db
    .updateTable('purchases.purchases')
    .set({ branch_id: toBranchId })
    .where('branch_id', '=', fromBranchId)
    .execute();
}
