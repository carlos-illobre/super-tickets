// Gastos (07 · pantalla 1; diseño de analysis, «API»): los meses desde la primera compra con su gasto
// y cuántas compras, lo que va del mes contra el mes pasado a esta altura, la inflación personal del
// mes en curso y del anterior, y la acumulada de 12 meses. Todo con las compras como están hoy (R2.9),
// en dos consultas: los totales y los ítems de 13 meses.
import {
  accumulated,
  lastMonths,
  monthlySpending,
  type PricedItem,
  type PurchaseTotal,
  personalInflation,
  soFar,
  twelveMonths,
} from '@super-tickets/shared/analysis';
import type { InflationMonth, SpendingResponse } from '@super-tickets/shared/contracts/analysis';
import { type LocalDate, type Month, monthOf, previousMonth } from '@super-tickets/shared/time';
import type { Purchases } from '../purchases/index.ts';

// La inflación de cada uno de los 12 meses, con los ítems desde el mes anterior al primero.
export async function inflationMonths(
  purchases: Purchases,
  today: LocalDate,
  first: Month | null,
): Promise<{ months: InflationMonth[]; items: PricedItem[] }> {
  const months = twelveMonths(today);
  const items = await purchases.items(previousMonth(months[0] as Month), monthOf(today));
  return {
    items,
    months: months.map((month) => {
      const hasPrevious = first !== null && month > first;
      const inflation = hasPrevious ? personalInflation(items, month) : undefined;
      return {
        month,
        isCurrent: month === monthOf(today),
        hasPrevious,
        percent: inflation?.percent ?? null,
        coveragePercent: inflation?.coveragePercent ?? null,
      };
    }),
  };
}

const monthsOf = (totals: PurchaseTotal[], months: Month[], today: LocalDate) =>
  months.map((month) => ({
    month,
    spentCents: monthlySpending(totals, month),
    purchaseCount: totals.filter((each) => monthOf(each.date) === month).length,
    isCurrent: month === monthOf(today),
  }));

export async function spending(purchases: Purchases, today: LocalDate): Promise<SpendingResponse> {
  const first = await purchases.firstMonth();
  const months = lastMonths(today, first);
  // Desde el primero de los meses o, si es el en curso, desde el anterior (R1.3).
  const from = [months[0] ?? monthOf(today), previousMonth(monthOf(today))].sort()[0] as Month;
  const [totals, inflation] = await Promise.all([
    purchases.totals(`${from}-01`, today),
    inflationMonths(purchases, today, first),
  ]);
  return {
    today,
    firstMonth: first,
    months: monthsOf(totals, months, today),
    soFar: soFar(totals, today),
    inflation: inflation.months
      .slice(-2)
      .reverse()
      .filter((month) => month.hasPrevious),
    accumulated: accumulated(inflation.months.map((month) => month.percent)),
  };
}
