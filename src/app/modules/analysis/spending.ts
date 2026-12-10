// Cómo se ve Gastos (07 · pantalla 1; maqueta 3), sin tecnología: el gasto del mes en curso, las
// barras de los meses con su escala, el mes elegido, los meses en lista y la inflación personal del
// mes en curso y del anterior con la acumulada.
import type { InflationMonth, SpendingResponse } from '@super-tickets/shared/contracts/analysis';
import {
  formatMoney,
  formatMonthName,
  formatMonthTitle,
  formatPercent,
  formatWholePercent,
} from '@super-tickets/shared/format';
import { previousMonth } from '@super-tickets/shared/time';
import { type SpendingCardView, spendingCard } from './rules.ts';
import { texts } from './texts.ts';

export type Bar = { month: string; label: string; name: string; height: string; current: boolean };
export type MonthRow = { month: string; title: string; amount: string };
export type InflationRow = {
  month: string;
  title: string;
  current: boolean;
  detail: string;
  // Sin productos para comparar, nada (R2.5).
  value: string | null;
};

export type SpendingView = {
  card: SpendingCardView;
  title: string;
  // Las líneas de la escala, de abajo arriba: «50 mil» y su altura.
  grid: { label: string; bottom: string }[];
  bars: Bar[];
  // El más nuevo arriba.
  list: MonthRow[];
  // Con un solo mes, nada: «Hace falta un mes más para comparar».
  inflation: { rows: InflationRow[]; accumulated: InflationRow | null } | null;
};

// La escala: el primer paso que deja las barras en hasta 2,6 pasos, en pesos (maqueta 3).
const steps = [50, 100, 200, 250, 500, 1000].map((thousands) => thousands * 100_000);
function scale(maxCents: number) {
  const step = steps.find((each) => maxCents / each <= 2.6) ?? 100_000_000;
  const top = Math.max(1, Math.ceil(maxCents / step)) * step;
  return { step, top };
}

const percentOf = (value: number, top: number) => `${(value / top) * 100}%`;

function inflationRow(month: InflationMonth): InflationRow {
  const name = formatMonthTitle(month.month, { year: false });
  const base = { month: month.month, title: name, current: month.isCurrent };
  return month.percent === null
    ? {
        ...base,
        detail: texts.nothingToCompare(
          formatMonthName(previousMonth(month.month)),
          formatMonthName(month.month),
        ),
        value: null,
      }
    : {
        ...base,
        detail: texts.coverage(formatWholePercent(month.coveragePercent as number)),
        value: formatPercent(month.percent),
      };
}

function inflationOf(data: SpendingResponse): SpendingView['inflation'] {
  if (data.months.length < 2) return null;
  const { percent, monthsWithNumber } = data.accumulated;
  return {
    rows: data.inflation.map(inflationRow),
    accumulated:
      percent === null
        ? null
        : {
            month: 'accumulated',
            title: texts.accumulated,
            current: false,
            detail: texts.accumulatedDetail(monthsWithNumber),
            value: formatPercent(percent),
          },
  };
}

function titleOf(months: SpendingResponse['months']) {
  if (months.length === 12) return texts.twelveMonths;
  if (months.length === 1) return texts.firstMonthTitle;
  return texts.since(formatMonthName((months[0] as { month: string }).month));
}

export function spendingView(data: SpendingResponse): SpendingView {
  const { months } = data;
  const { step, top } = scale(Math.max(...months.map((month) => month.spentCents)));
  const card = spendingCard({ ...data.soFar, isFirstMonth: months.length === 1 }, data.today);
  return {
    card: { ...card, label: `${card.label} · ${texts.current}` },
    title: titleOf(months),
    grid: Array.from({ length: top / step }, (_, index) => ({
      label: texts.thousands(((index + 1) * step) / 100_000),
      bottom: percentOf((index + 1) * step, top),
    })),
    bars: months.map((month) => ({
      month: month.month,
      label: formatMonthName(month.month).slice(0, 3),
      name: `${formatMonthTitle(month.month, { year: false })}: ${formatMoney(month.spentCents)}`,
      height: percentOf(month.spentCents, top),
      current: month.isCurrent,
    })),
    list: months
      .map((month) => ({
        month: month.month,
        title: `${formatMonthTitle(month.month, { year: false })}${month.isCurrent ? ` · ${texts.current}` : ''}`,
        amount: formatMoney(month.spentCents),
      }))
      .reverse(),
    inflation: inflationOf(data),
  };
}

type MonthSpending = SpendingResponse['months'][number];

// El mes elegido en las barras (el en curso, si no se eligió): «Diciembre 2026», su gasto y cuántas
// compras.
export function selectedView(data: SpendingResponse, month: string | null) {
  const found =
    data.months.find((each) => each.month === month) ?? (data.months.at(-1) as MonthSpending);
  const count = texts.purchaseCount(found.purchaseCount);
  return {
    month: found.month,
    title: formatMonthTitle(found.month),
    amount: formatMoney(found.spentCents),
    detail: `${found.isCurrent ? `${texts.inCourse} · ` : ''}${count} · ${texts.seeThem}`,
  };
}

export type SelectedView = ReturnType<typeof selectedView>;
