// Lo que cuesta leer tickets (02 · R1.5; 08 · R3): las lecturas de un mes y el gasto de cada mes,
// contados en la hora de Argentina. Lo lee settings por su puerto `ReadingCosts`.
import type { ReadingRow } from '@supermercado/shared/contracts/settings';
import { timeZone } from '@supermercado/shared/time';
import { type Kysely, sql } from 'kysely';
import type { DB } from './tables.generated.ts';

export type ReadingCosts = {
  monthCosts(month: string): Promise<{ totalMicroUsd: number; readings: ReadingRow[] }>;
  monthlyTotals(): Promise<{ month: string; totalMicroUsd: number }[]>;
};

const monthOf = sql<string>`to_char(started_at at time zone ${sql.lit(timeZone)}, 'YYYY-MM')`;

export function createCosts(db: Kysely<DB>): ReadingCosts {
  return {
    async monthCosts(month) {
      const rows = await db
        .selectFrom('receipt_reader.readings')
        .selectAll()
        .where(monthOf, '=', month)
        .orderBy('started_at', 'desc')
        .execute();
      const readings = rows.map((row) => ({
        id: row.id,
        startedAt: row.started_at.toISOString(),
        reader: row.reader,
        imageCount: row.image_count,
        durationMs: row.duration_ms,
        costMicroUsd: Number(row.cost_usd_micros),
        ending: row.ending,
        purchaseId: row.purchase_id,
      }));
      const totalMicroUsd = readings.reduce((sum, row) => sum + row.costMicroUsd, 0);
      return { totalMicroUsd, readings };
    },
    async monthlyTotals() {
      const rows = await db
        .selectFrom('receipt_reader.readings')
        .select([monthOf.as('month'), sql<string>`sum(cost_usd_micros)`.as('total')])
        .groupBy(monthOf)
        .orderBy('month')
        .execute();
      return rows.map((row) => ({ month: row.month, totalMicroUsd: Number(row.total) }));
    },
  };
}
