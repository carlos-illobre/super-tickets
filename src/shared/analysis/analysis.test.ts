// Las cuentas del análisis (07 · R1, R2): cada escenario con sus números.
import { describe, expect, it } from 'vitest';
import {
  accumulated,
  lastMonths,
  monthlyPrice,
  monthlySpending,
  type PricedItem,
  personalInflation,
  priceHistory,
  soFar,
  twelveMonths,
} from './index.ts';

const item = (
  productId: string,
  month: string,
  amountCents: number,
  quantityMilli: number | null = 1000,
): PricedItem => ({ productId, month, amountCents, quantityMilli });

describe('el gasto del mes', () => {
  it('analysis-E01, E02, E18: suma los totales impresos de las compras del mes', () => {
    const purchases = [
      { date: '2026-12-06', totalCents: 7_708_215 },
      { date: '2026-12-07', totalCents: 5_000_000 },
      { date: '2026-12-08', totalCents: 2_000_000 },
      { date: '2026-11-30', totalCents: 1_000_000 },
    ];
    expect(monthlySpending(purchases, '2026-12')).toBe(14_708_215);
  });

  it('analysis-E03, E04: desde la primera compra, hasta 12 meses; los vacíos también', () => {
    expect(lastMonths('2026-12-08', '2026-08')).toEqual([
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(lastMonths('2026-12-08', '2024-01')).toHaveLength(12);
    expect(lastMonths('2026-12-08', '2024-01')[0]).toBe('2026-01');
    expect(lastMonths('2026-12-08', null)).toEqual([]);
    expect(twelveMonths('2027-02-01').slice(0, 2)).toEqual(['2026-03', '2026-04']);
  });

  it('analysis-E06: «a esta altura del mes pasado», del 1 al 8 de noviembre', () => {
    const purchases = [
      { date: '2026-12-02', totalCents: 12_000_000 },
      { date: '2026-11-08', totalCents: 10_000_000 },
      { date: '2026-11-09', totalCents: 5_000_000 },
    ];
    const result = soFar(purchases, '2026-12-08');
    expect(result).toMatchObject({ spentCents: 12_000_000, lastMonthSoFarCents: 10_000_000 });
    expect(result.changePercent).toBeCloseTo(20);
  });

  it('analysis-E05: el 31 de marzo toma febrero entero; sin nada el mes pasado, sin cambio', () => {
    const purchases = [
      { date: '2027-02-28', totalCents: 100 },
      { date: '2027-03-31', totalCents: 200 },
    ];
    expect(soFar(purchases, '2027-03-31')).toMatchObject({ lastMonthSoFarCents: 100 });
    expect(soFar([{ date: '2027-03-01', totalCents: 200 }], '2027-04-01')).toEqual({
      spentCents: 0,
      lastMonthSoFarCents: 200,
      changePercent: -100,
    });
    expect(soFar(purchases, '2027-04-01').changePercent).toBeNull();
  });
});

describe('la inflación personal', () => {
  const milkAndCocoa = [
    item('leche', '2026-11', 720_000, 3000),
    item('leche', '2026-12', 779_361, 3000),
    item('cacao', '2026-11', 1_200_000),
    item('cacao', '2026-12', 1_315_875),
  ];

  it('analysis-E08: la leche +8,2 % y el cacao +9,7 %, ponderados por noviembre, dan +9,1 %', () => {
    const inflation = personalInflation(milkAndCocoa, '2026-12');
    expect(inflation.percent?.toFixed(1)).toBe('9.1');
    expect(inflation.coveragePercent).toBe(100);
    expect(inflation.products.map((product) => product.productId)).toEqual(['cacao', 'leche']);
    expect(inflation.products[1]).toMatchObject({ previousPriceCents: 240_000 });
    expect(inflation.products[1]?.priceCents).toBeCloseTo(259_787);
    expect(inflation.products[1]?.changePercent.toFixed(1)).toBe('8.2');
  });

  it('analysis-E09, E10: entra lo que tiene el mismo producto; otro producto no', () => {
    // La identidad de producto ya junta el código de barras entre comercios (06 · R1).
    const items = [
      item('coca', '2026-11', 100_000),
      item('coca', '2026-12', 110_000),
      item('bife-diarco', '2026-11', 500_000),
      item('bife-coto', '2026-12', 550_000),
    ];
    const inflation = personalInflation(items, '2026-12');
    expect(inflation.products.map((product) => product.productId)).toEqual(['coca']);
    expect(inflation.percent?.toFixed(1)).toBe('10.0');
  });

  it('analysis-E11: sin productos de los dos meses, no hay número', () => {
    expect(personalInflation([item('pan', '2026-12', 100)], '2026-12')).toEqual({
      month: '2026-12',
      percent: null,
      coveragePercent: null,
      products: [],
    });
  });

  it('analysis-E12: la cobertura es lo comparado sobre todos los importes del mes', () => {
    const items = [
      item('leche', '2026-11', 50_000),
      item('leche', '2026-12', 5_500_000),
      item('pan', '2026-12', 4_500_000),
      // Lo que vuelve en negativo no cuenta.
      item('envase', '2026-12', -100_000),
    ];
    expect(personalInflation(items, '2026-12').coveragePercent).toBeCloseTo(55);
  });

  it('analysis-E13: el precio es antes de los descuentos; sin cantidad, el ítem no tiene precio', () => {
    // El importe del ítem es el de lista: el descuento va aparte.
    const items = [item('cacao', '2026-11', 1_200_000), item('cacao', '2026-12', 1_200_000)];
    expect(personalInflation(items, '2026-12').percent).toBe(0);
    expect(monthlyPrice({ amountCents: 100, quantityMilli: 0 })).toBeNull();
    const unread = [item('cacao', '2026-11', 100, null), item('cacao', '2026-12', 100)];
    expect(personalInflation(unread, '2026-12').percent).toBeNull();
    const unreadNow = [item('cacao', '2026-11', 100), item('cacao', '2026-12', 100, null)];
    expect(personalInflation(unreadNow, '2026-12').percent).toBeNull();
  });

  it('analysis-E14: +3,0 % y +2,0 % encadenados dan +5,1 % con 2 meses', () => {
    const result = accumulated([null, 3, null, 2]);
    expect(result.percent?.toFixed(1)).toBe('5.1');
    expect(result.monthsWithNumber).toBe(2);
    expect(accumulated([null, null])).toEqual({ percent: null, monthsWithNumber: 0 });
  });
});

describe('la evolución del precio de un producto', () => {
  it('products-E15: el bife, 1 kg a $ 25.000 y 2 kg a $ 26.000 en el mes, vale $ 25.666,67 el kilo', () => {
    const history = priceHistory(
      [item('steak', '2026-12', 2_500_000, 1000), item('steak', '2026-12', 5_200_000, 2000)],
      ['2026-11', '2026-12'],
    );
    expect(history.months).toHaveLength(1);
    expect(Math.round(history.months[0]?.priceCents as number)).toBe(2_566_667);
    expect(history.months[0]?.changePercent).toBeNull();
    expect(history.lastChange).toBeNull();
    expect(history.yearChangePercent).toBeNull();
  });

  it('products-E14: la leche a $ 2.400 en noviembre y $ 2.597,87 en diciembre, +8,2 % contra noviembre', () => {
    const history = priceHistory(
      [item('milk', '2026-11', 240_000), item('milk', '2026-12', 779_361, 3000)],
      ['2026-10', '2026-11', '2026-12'],
    );
    expect(history.months.map((month) => month.month)).toEqual(['2026-11', '2026-12']);
    expect(history.lastChange?.against).toBe('2026-11');
    expect(history.lastChange?.percent.toFixed(1)).toBe('8.2');
  });

  it('contra el mes anterior en que se compró y contra el primero de los meses; fuera de los meses y lo devuelto no cuentan', () => {
    const history = priceHistory(
      [
        item('bread', '2025-11', 100_000),
        item('bread', '2026-01', 200_000),
        item('bread', '2026-05', 220_000),
        item('bread', '2026-05', -220_000),
        item('bread', '2026-09', 250_000),
        item('bread', '2026-10', 0, null),
      ],
      ['2026-01', '2026-05', '2026-09', '2026-10'],
    );
    expect(history.months.map((month) => [month.month, month.changePercent])).toEqual([
      ['2026-01', null],
      ['2026-05', 10.000000000000009],
      ['2026-09', 13.636363636363647],
    ]);
    expect(history.lastChange?.against).toBe('2026-05');
    expect(history.yearChangePercent).toBe(25);
  });
});
