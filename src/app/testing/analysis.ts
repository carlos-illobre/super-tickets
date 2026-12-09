// Gastos en las pruebas de la aplicación: lo que contesta el servidor, de agosto a diciembre de 2026,
// con la inflación de diciembre y de noviembre y la acumulada (07; E03, E04, E06, E08, E12, E14).
import type { InflationMonth, SpendingResponse } from '@supermercado/shared/contracts/analysis';
import { openSignedIn } from './open.ts';
import { fakeServer, type Routes } from './server.ts';

const month = (name: string, spentCents: number, purchaseCount: number) => ({
  month: name,
  spentCents,
  purchaseCount,
  isCurrent: name === '2026-12',
});

export const inflationOf = (change: Partial<InflationMonth> = {}): InflationMonth => ({
  month: '2026-12',
  isCurrent: true,
  hasPrevious: true,
  percent: 9.127,
  coveragePercent: 55,
  ...change,
});

export const spendingOf = (change: Partial<SpendingResponse> = {}): SpendingResponse => ({
  today: '2026-12-08',
  firstMonth: '2026-08',
  months: [
    month('2026-08', 9_000_000, 2),
    month('2026-09', 11_500_000, 3),
    month('2026-10', 0, 0),
    month('2026-11', 10_000_000, 3),
    month('2026-12', 12_000_000, 2),
  ],
  soFar: { spentCents: 12_000_000, lastMonthSoFarCents: 10_000_000, changePercent: 20 },
  inflation: [
    inflationOf(),
    inflationOf({ month: '2026-11', isCurrent: false, percent: null, coveragePercent: null }),
  ],
  accumulated: { percent: 5.06, monthsWithNumber: 2 },
  ...change,
});

export async function openSpending(routes: Routes = {}) {
  const server = fakeServer({ 'GET /api/analysis/spending': [200, spendingOf()], ...routes });
  await openSignedIn();
  const { frameKit } = await import('../views/standard/app/frame-kit.ts');
  await frameKit.go('Gastos');
  return server;
}
