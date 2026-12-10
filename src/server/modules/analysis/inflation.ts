// De dónde sale la inflación (07 · pantalla 2, R2.8; diseño de analysis, «API»): los productos que
// entraron en la cuenta de un mes, con su nombre, y los 12 meses que forman la acumulada. Todo con las
// compras como están hoy (R2.9).
import { accumulated, personalInflation } from '@super-tickets/shared/analysis';
import type { AccumulatedSource, InflationSource } from '@super-tickets/shared/contracts/analysis';
import { type LocalDate, type Month, monthOf, previousMonth } from '@super-tickets/shared/time';
import type { ProductSummary, Products } from '../products/index.ts';
import type { Purchases } from '../purchases/index.ts';
import { inflationMonths } from './spending.ts';

export type InflationDeps = { purchases: Purchases; products: Products };

export async function inflationSource(
  { purchases, products }: InflationDeps,
  today: LocalDate,
  month: Month,
): Promise<InflationSource> {
  const first = await purchases.firstMonth();
  const inflation = personalInflation(await purchases.items(previousMonth(month), month), month);
  const names = await products.summaries(inflation.products.map((each) => each.productId));
  return {
    today,
    firstMonth: first,
    month,
    isCurrent: month === monthOf(today),
    hasPrevious: first !== null && month > first,
    percent: inflation.percent,
    coveragePercent: inflation.coveragePercent,
    products: inflation.products.map((each) => ({
      ...each,
      name: (names.get(each.productId) as ProductSummary).name,
    })),
  };
}

export async function accumulatedSource(
  purchases: Purchases,
  today: LocalDate,
): Promise<AccumulatedSource> {
  const { months } = await inflationMonths(purchases, today, await purchases.firstMonth());
  return { ...accumulated(months.map((month) => month.percent)), months };
}
