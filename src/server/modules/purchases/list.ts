// Las compras de un mes (04 · R2; 04 · pantalla 1): cada una con su cadena, su sucursal, la fecha, el
// total y la marca «no cierra por», que se calcula con la tolerancia vigente (R1.4) desde lo guardado,
// sin leer los ítems. El comercio y la sucursal se piden a su fachada en lote.

import type { PurchasesMonth } from '@supermercado/shared/contracts/purchases';
import { sumCents } from '@supermercado/shared/money';
import { monthOf } from '@supermercado/shared/time';
import { sql } from 'kysely';
import type { Settings } from '../settings/index.ts';
import { chainOf, type Stores } from '../stores/index.ts';
import type { Db } from './data.ts';
import { notBalancedBy } from './rules.ts';

// Las compras de un mes (`YYYY-MM`), la más nueva arriba (04 · R2.1), con lo guardado para saber si
// cierran sin leer sus ítems.
const purchasesOfMonth = (db: Db, month: string) =>
  db
    .selectFrom('purchases.purchases')
    .select([
      'id',
      'store_id',
      'branch_id',
      'trade_name',
      sql<string>`to_char(date, 'YYYY-MM-DD')`.as('date'),
      'time',
      'total_cents',
      'lines_total_cents',
      'discounts_total_cents',
    ])
    .where('date', '>=', sql<Date>`${`${month}-01`}::date`)
    .where('date', '<', sql<Date>`(${`${month}-01`}::date + interval '1 month')`)
    .orderBy('date', 'desc')
    .orderBy(sql`time desc nulls last`)
    .orderBy('created_at', 'desc')
    .execute();

// El mes de la primera compra, o nada si no hay ninguna.
async function firstMonth(db: Db): Promise<string | null> {
  const row = await db
    .selectFrom('purchases.purchases')
    .select(sql<string | null>`to_char(min(date), 'YYYY-MM')`.as('month'))
    .executeTakeFirstOrThrow();
  return row.month;
}

type Deps = { stores: Stores; settings: Settings };

export async function monthList(
  db: Db,
  { stores, settings }: Deps,
  month: string,
  today: string,
): Promise<PurchasesMonth> {
  const [rows, first] = await Promise.all([purchasesOfMonth(db, month), firstMonth(db)]);
  const branchIds = rows.flatMap((row) => (row.branch_id === null ? [] : [row.branch_id]));
  const [storeSummaries, branchNames] = await Promise.all([
    stores.summaries([...new Set(rows.map((row) => row.store_id))]),
    stores.branchNames([...new Set(branchIds)]),
  ]);
  const toleranceCents = settings.balanceToleranceCents();
  const purchases = rows.map((row) => {
    const differenceCents =
      row.total_cents - (Number(row.lines_total_cents) - Number(row.discounts_total_cents));
    const store = storeSummaries.get(row.store_id) as Parameters<typeof chainOf>[0];
    return {
      id: row.id,
      store: chainOf(store, row.trade_name),
      branch: row.branch_id === null ? null : (branchNames.get(row.branch_id) as string),
      date: row.date,
      time: row.time,
      totalCents: row.total_cents,
      notBalancedByCents: notBalancedBy({
        differenceCents,
        isBalanced: Math.abs(differenceCents) <= toleranceCents,
      }),
    };
  });
  return {
    today,
    month,
    isCurrent: month === monthOf(today),
    firstMonth: first,
    count: purchases.length,
    totalCents: sumCents(purchases.map((purchase) => purchase.totalCents)),
    purchases,
  };
}
