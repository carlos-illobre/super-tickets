// Cómo se ve el detalle de un producto (06 · pantalla 2, R5.3, R5.4; maqueta 3), sin tecnología: sus
// datos, el gráfico de línea de los precios del mes en los últimos 12 meses con el mes elegido arriba,
// cuánto cambió contra el mes anterior en que se compró y en 12 meses, la tabla de cada mes y sus
// compras, la más nueva arriba.
import { twelveMonths } from '@super-tickets/shared/analysis';
import type { PriceMonth, ProductDetail } from '@super-tickets/shared/contracts/products';
import type { Chain } from '@super-tickets/shared/contracts/purchases';
import {
  formatDiscount,
  formatListDate,
  formatMoney,
  formatMonthName,
  formatMonthTitle,
  formatPercent,
  formatQuantity,
} from '@super-tickets/shared/format';
import { texts } from './texts.ts';

export type Fact = { label: string; value: string };

// El gráfico en las medidas de la maqueta: 340 × 150, con lugar a la izquierda para los precios.
export const chartSize = { width: 340, height: 150, left: 50, right: 10, top: 10, bottom: 20 };

export type PriceChart = {
  // Las tres líneas de guía con su precio, sin centavos.
  grid: { y: number; label: string }[];
  // La inicial de cada uno de los 12 meses; el elegido, resaltado.
  axis: { x: number; letter: string; selected: boolean }[];
  // Un punto por mes con compras, con la franja que se toca para elegirlo.
  points: { x: number; y: number; title: string; from: number; to: number }[];
};

export type Readout = { title: string; price: string; change: [string, string] };

// «+8,2 % contra noviembre · +41,0 % en 12 meses».
export type Delta = { change: string; against: string; year: string } | { only: string };

export type MonthRow = { month: string; price: string; change: string };

export type PurchaseRow = {
  id: string;
  store: Chain;
  // «06/12 · 3 un.».
  detail: string;
  discounts: { name: string; amount: string }[];
  price: string;
};

export type ProductView = {
  name: string;
  facts: Fact[];
  per: string;
  delta: Delta | null;
  months: MonthRow[];
  purchases: PurchaseRow[];
  today: string;
  detail: ProductDetail;
};

const priceOf = (cents: number) => formatMoney(Math.round(cents));

function factsOf({ product }: ProductDetail): Fact[] {
  const code = {
    label: texts.codes[product.codeKind ?? 'none'],
    value: product.code ?? texts.noCode,
  };
  // Con código de barras, ninguno: el producto no es de un comercio (R1.1).
  const store =
    product.storeName === null ? [] : [{ label: texts.store, value: product.storeName }];
  return [{ label: texts.unit, value: texts.units[product.unit] }, code, ...store];
}

function deltaOf(detail: ProductDetail): Delta | null {
  if (detail.months.length === 0) return null;
  if (detail.lastChange === null) return { only: texts.oneMonth };
  return {
    change: formatPercent(detail.lastChange.percent),
    against: texts.against(formatMonthName(detail.lastChange.against)),
    year: formatPercent(detail.yearChangePercent as number),
  };
}

export function productView(detail: ProductDetail): ProductView {
  return {
    name: detail.product.name,
    facts: factsOf(detail),
    per: texts.per[detail.product.unit],
    delta: deltaOf(detail),
    months: detail.months
      .map((month) => ({
        month: formatMonthTitle(month.month, { year: false }),
        price: priceOf(month.priceCents),
        change: month.changePercent === null ? '' : formatPercent(month.changePercent),
      }))
      .reverse(),
    purchases: detail.purchases.map((purchase) => ({
      id: purchase.purchaseId,
      store: purchase.store,
      detail: `${formatListDate(purchase.date, detail.today)} · ${
        purchase.quantityMilli === null
          ? texts.unread
          : formatQuantity(purchase.quantityMilli, detail.product.unit)
      }`,
      discounts: purchase.discounts.map((discount) => ({
        name: discount.name ?? texts.discount,
        amount: formatDiscount(discount.amountCents),
      })),
      price: purchase.unitPriceCents === null ? texts.unread : formatMoney(purchase.unitPriceCents),
    })),
    today: detail.today,
    detail,
  };
}

// El mes elegido arriba del gráfico: su precio y cuánto cambió contra el anterior en que se compró.
export function readoutOf(view: ProductView, selected: number): Readout {
  const { months } = view.detail;
  const month = months[selected] as PriceMonth;
  const before = months[selected - 1];
  return {
    title: `${formatMonthTitle(month.month)} · ${view.per}`,
    price: priceOf(month.priceCents),
    change: before
      ? [formatPercent(month.changePercent as number), texts.against(formatMonthName(before.month))]
      : (texts.firstMonth as [string, string]),
  };
}

export function priceChart(view: ProductView, selected: number): PriceChart {
  const { width, height, left, right, top, bottom } = chartSize;
  const window = twelveMonths(view.today);
  const xOf = (month: string) => left + (window.indexOf(month) / 11) * (width - left - right);
  const prices = view.detail.months.map((month) => month.priceCents);
  let low = Math.min(...prices);
  let high = Math.max(...prices);
  if (high === low) [low, high] = [low * 0.95, high * 1.05];
  const pad = (high - low) * 0.15;
  const yOf = (cents: number) =>
    top + (1 - (cents - low + pad) / (high - low + 2 * pad)) * (height - top - bottom);
  const chosen = view.detail.months[selected]?.month;
  const xs = view.detail.months.map((month) => xOf(month.month));
  return {
    grid: [0, 0.5, 1].map((part) => {
      const cents = low + (high - low) * part;
      return { y: yOf(cents), label: priceOf(cents).slice(0, -3) };
    }),
    axis: window.map((month) => ({
      x: xOf(month),
      letter: formatMonthName(month).charAt(0).toUpperCase(),
      selected: month === chosen,
    })),
    points: view.detail.months.map((month, index) => ({
      x: xs[index] as number,
      y: yOf(month.priceCents),
      title: `${formatMonthTitle(month.month)}: ${priceOf(month.priceCents)}`,
      from: index === 0 ? 0 : ((xs[index - 1] as number) + (xs[index] as number)) / 2,
      to: index === xs.length - 1 ? width : ((xs[index] as number) + (xs[index + 1] as number)) / 2,
    })),
  };
}
