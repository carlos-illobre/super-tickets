// Cómo se ve de dónde sale la inflación (07 · pantalla 2, R2.6, R2.8; maqueta 3), sin tecnología: el
// mes con sus flechas, su inflación y su cobertura, y los productos que entraron, primero el que más
// aportó, con su precio en los dos meses; y la acumulada con los 12 meses que la forman.
import type { AccumulatedSource, InflationSource } from '@super-tickets/shared/contracts/analysis';
import {
  formatMoney,
  formatMonthName,
  formatMonthTitle,
  formatPercent,
  formatWholePercent,
} from '@super-tickets/shared/format';
import { monthOf, previousMonth } from '@super-tickets/shared/time';
import { texts } from './texts.ts';

export type SourceProduct = { id: string; name: string; prices: string; change: string };

export type InflationSourceView = {
  // «Diciembre 2026 · en curso» y «contra noviembre».
  title: string;
  summary: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  // Sin productos para comparar, lo que dice en su lugar (R2.5).
  empty: string | null;
  value: string;
  coverage: string;
  products: SourceProduct[];
};

const short = (month: string) => formatMonthName(month).slice(0, 3);

export function inflationSourceView(data: InflationSource): InflationSourceView {
  const before = previousMonth(data.month);
  return {
    title: `${formatMonthTitle(data.month)}${data.isCurrent ? ` · ${texts.current}` : ''}`,
    summary: texts.against(formatMonthName(before)),
    // Desde el mes siguiente a la primera compra hasta el en curso.
    canGoPrevious: data.firstMonth !== null && before > data.firstMonth,
    canGoNext: data.month < monthOf(data.today),
    empty:
      data.percent === null
        ? texts.nothingToCompare(formatMonthName(before), formatMonthName(data.month))
        : null,
    value: data.percent === null ? '' : formatPercent(data.percent),
    coverage: formatWholePercent(data.coveragePercent ?? 0),
    products: data.products.map((product) => ({
      id: product.productId,
      name: product.name,
      prices: texts.prices(
        short(before),
        formatMoney(Math.round(product.previousPriceCents)),
        short(data.month),
        formatMoney(Math.round(product.priceCents)),
      ),
      change: formatPercent(product.changePercent),
    })),
  };
}

export type AccumulatedMonth = {
  month: string;
  title: string;
  current: boolean;
  detail: string;
  value: string;
  // Solo un mes con número abre sus productos.
  opens: boolean;
};

export type AccumulatedView = { value: string; months: string; rows: AccumulatedMonth[] };

const numberOf = (percent: number | null) =>
  percent === null ? texts.noNumber : formatPercent(percent);

function detailOf(month: AccumulatedSource['months'][number]) {
  if (!month.hasPrevious) return texts.noPreviousMonth;
  if (month.coveragePercent === null) return texts.noProducts;
  return texts.monthCoverage(formatWholePercent(month.coveragePercent));
}

export function accumulatedView(data: AccumulatedSource): AccumulatedView {
  return {
    value: numberOf(data.percent),
    months: texts.ofTwelve(data.monthsWithNumber),
    rows: data.months
      .map((month) => ({
        month: month.month,
        title: formatMonthTitle(month.month, { year: false }),
        current: month.isCurrent,
        detail: detailOf(month),
        value: numberOf(month.percent),
        opens: month.percent !== null,
      }))
      .reverse(),
  };
}
