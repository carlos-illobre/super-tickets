// Las cuentas del análisis (07; diseño de analysis, «Cuentas»), puras: el gasto de cada mes, «a esta
// altura del mes pasado», el precio de un producto en el mes y la inflación personal, del mes y
// acumulada. Todo sale de las compras como están hoy (R2.9). Los porcentajes van enteros, sin
// redondear: se redondean a un decimal recién al mostrarlos.
import { sumCents } from '../money/index.ts';
import {
  type LocalDate,
  type Month,
  monthOf,
  previousMonth,
  sameDayLastMonth,
} from '../time/index.ts';

// Lo que se suma de una compra: su total impreso (R1.1).
export type PurchaseTotal = { date: LocalDate; totalCents: number };

// Un ítem para el precio del mes: su importe antes de los descuentos y su cantidad (R2.2).
export type PricedItem = {
  productId: string;
  month: Month;
  amountCents: number;
  quantityMilli: number | null;
};

// El cambio de `before` a `after` en porcentaje; sin `before`, nada.
export const changePercent = (after: number, before: number): number | null =>
  before === 0 ? null : (after / before - 1) * 100;

// R1.1: la suma de los totales impresos de las compras del mes (E01, E02, E18).
export const monthlySpending = (purchases: readonly PurchaseTotal[], month: Month): number =>
  sumCents(purchases.filter((each) => monthOf(each.date) === month).map((each) => each.totalCents));

// Los 12 meses que terminan en el en curso, del más viejo al más nuevo (R1.2, R2.6).
export function twelveMonths(today: LocalDate): Month[] {
  const months = [monthOf(today)];
  while (months.length < 12) months.unshift(previousMonth(months[0] as Month));
  return months;
}

// R1.2: de esos, desde el de la primera compra; un mes sin compras vale cero (E03, E04).
export const lastMonths = (today: LocalDate, firstMonth: Month | null): Month[] =>
  firstMonth === null ? [] : twelveMonths(today).filter((month) => month >= firstMonth);

// R1.3: lo que va del mes y lo del mes pasado del día 1 al mismo día (o a su último), con el cambio
// (E05, E06).
export function soFar(purchases: readonly PurchaseTotal[], today: LocalDate) {
  const spentCents = monthlySpending(purchases, monthOf(today));
  const until = sameDayLastMonth(today);
  const lastMonthSoFarCents = monthlySpending(
    purchases.filter((each) => each.date <= until),
    monthOf(until),
  );
  return {
    spentCents,
    lastMonthSoFarCents,
    changePercent: changePercent(spentCents, lastMonthSoFarCents),
  };
}

type Bought = { amountCents: number; quantityMilli: number };

// Lo comprado de cada producto en el mes; los ítems en negativo no cuentan (R2.1).
function boughtIn(items: readonly PricedItem[], month: Month) {
  const bought = new Map<string, Bought>();
  for (const item of items) {
    if (item.month !== month || item.amountCents <= 0) continue;
    const sum = bought.get(item.productId) ?? { amountCents: 0, quantityMilli: 0 };
    sum.amountCents += item.amountCents;
    sum.quantityMilli += item.quantityMilli ?? 0;
    bought.set(item.productId, sum);
  }
  return bought;
}

// R2.2: los importes antes de los descuentos sobre las cantidades, en centavos por unidad o por kilo
// (E13); sin cantidad, nada.
export const monthlyPrice = ({ amountCents, quantityMilli }: Bought): number | null =>
  quantityMilli === 0 ? null : (amountCents * 1000) / quantityMilli;

// La evolución del precio de un producto (06 · R5.2, R5.3): de los meses dados, los que tienen compras,
// con su precio del mes y el cambio contra el mes anterior en que se compró; y el del último contra el
// anterior y contra el primero (06 · E14, E15, E18). `items` son los de un solo producto.
export function priceHistory(items: readonly PricedItem[], months: readonly Month[]) {
  const priced = months.flatMap((month) => {
    const [bought] = boughtIn(items, month).values();
    const priceCents = bought && monthlyPrice(bought);
    return priceCents ? [{ month, priceCents }] : [];
  });
  const rows = priced.map((row, index) => {
    const before = priced[index - 1];
    return {
      ...row,
      changePercent: before ? changePercent(row.priceCents, before.priceCents) : null,
    };
  });
  const [first] = rows;
  const last = rows.at(-1);
  const before = rows.at(-2);
  return {
    months: rows,
    lastChange:
      last && before ? { against: before.month, percent: last.changePercent as number } : null,
    yearChangePercent:
      first && last && before ? changePercent(last.priceCents, first.priceCents) : null,
  };
}

export type InflationProduct = {
  productId: string;
  previousPriceCents: number;
  priceCents: number;
  changePercent: number;
  // Lo que aportó a la inflación del mes, en puntos: lo que pesa por cuánto cambió (R2.8).
  contribution: number;
};

export type Inflation = {
  month: Month;
  // Sin productos para comparar, nada (R2.5).
  percent: number | null;
  coveragePercent: number | null;
  // Primero el que más aportó (R2.8).
  products: InflationProduct[];
};

type Compared = InflationProduct & { weight: number; amountCents: number };

function compared(previous: Map<string, Bought>, current: Map<string, Bought>): Compared[] {
  return [...current].flatMap(([productId, now]) => {
    const before = previous.get(productId);
    const priceCents = monthlyPrice(now);
    const previousPriceCents = before && monthlyPrice(before);
    if (!before || priceCents === null || !previousPriceCents) return [];
    const change = (priceCents / previousPriceCents - 1) * 100;
    return [
      {
        productId,
        previousPriceCents,
        priceCents,
        changePercent: change,
        contribution: 0,
        weight: before.amountCents,
        amountCents: now.amountCents,
      },
    ];
  });
}

// R2.1, R2.3, R2.4: los productos comprados en el mes y en el anterior, cada cambio de precio
// ponderado por lo gastado en él el mes anterior; la cobertura, sobre todos los importes del mes
// (E08–E13).
export function personalInflation(items: readonly PricedItem[], month: Month): Inflation {
  const current = boughtIn(items, month);
  const rows = compared(boughtIn(items, previousMonth(month)), current);
  if (rows.length === 0) return { month, percent: null, coveragePercent: null, products: [] };
  const weights = sumCents(rows.map((row) => row.weight));
  const all = sumCents([...current.values()].map((each) => each.amountCents));
  const products = rows
    .map(({ weight, amountCents: _, ...row }) => ({
      ...row,
      contribution: (weight * row.changePercent) / weights,
    }))
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));
  return {
    month,
    percent: products.reduce((sum, row) => sum + row.contribution, 0),
    coveragePercent: (sumCents(rows.map((row) => row.amountCents)) / all) * 100,
    products,
  };
}

// R2.6: encadena los meses que tienen número y dice con cuántos (E14).
export function accumulated(percents: readonly (number | null)[]) {
  const withNumber = percents.filter((percent) => percent !== null);
  return {
    percent:
      withNumber.length === 0
        ? null
        : (withNumber.reduce((factor, percent) => factor * (1 + percent / 100), 1) - 1) * 100,
    monthsWithNumber: withNumber.length,
  };
}
