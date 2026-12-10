// Cómo se ve el gasto del mes (07 · R1.1, R1.3; maqueta 3), sin tecnología: el mes, lo que va gastado
// con los centavos más chicos y lo que se llevaba a esta altura del mes pasado, con el cambio.
import type { HomeResponse } from '@super-tickets/shared/contracts/app';
import { formatMoney, formatMonthTitle, formatPercent } from '@super-tickets/shared/format';
import { type LocalDate, monthOf } from '@super-tickets/shared/time';
import { texts } from './texts.ts';

export type SpendingCardView = {
  // «Diciembre».
  label: string;
  // «$ 412.300» y «,00».
  amount: string;
  cents: string;
  // Lo del mes pasado a esta altura y el cambio, «(+8,5 %)»; el primer mes, el texto que lo dice.
  lastMonth: { amount: string; change: string | null } | { first: string };
};

type MonthlySpending = NonNullable<HomeResponse['monthlySpending']>;

// El importe partido antes de los centavos: «$ 412.300» y «,00».
export function splitMoney(cents: number) {
  const text = formatMoney(cents);
  const comma = text.lastIndexOf(',');
  return { amount: text.slice(0, comma), cents: text.slice(comma) };
}

export function spendingCard(spending: MonthlySpending, today: LocalDate): SpendingCardView {
  return {
    label: formatMonthTitle(monthOf(today), { year: false }),
    ...splitMoney(spending.spentCents),
    lastMonth: spending.isFirstMonth
      ? { first: texts.firstMonth }
      : {
          amount: formatMoney(spending.lastMonthSoFarCents),
          change:
            spending.changePercent === null ? null : `(${formatPercent(spending.changePercent)})`,
        },
  };
}
