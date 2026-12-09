// Juntar renglones, lo pagado, el ahorro y el QR (02 · R2.2, R4; 04 · R1.2, R1.3).
import { describe, expect, it } from 'vitest';
import type { ReadLine, ReadPurchase } from '../contracts/receipt-reader.ts';
import { applyQr, checkPurchase, mergeLines, paidAmounts, savingsOf } from './index.ts';

const beef = '15% En Cortes de Carne Vacuna Seleccionada';

const line = (change: Partial<ReadLine>): ReadLine => ({
  description: 'Renglón',
  code: null,
  codeKind: null,
  quantityMilli: 1000,
  unit: 'unit',
  unitPriceCents: 100,
  amountCents: 100,
  discounts: [],
  cleanName: null,
  ...change,
});

const bife = (quantityMilli: number, amountCents: number, discount: number) =>
  line({
    description: 'Bife De Chorizo En Trozo x Kg',
    code: '17637',
    codeKind: 'internal',
    quantityMilli,
    unit: 'kg',
    unitPriceCents: 2_549_900,
    amountCents,
    discounts: [{ name: beef, amountCents: discount }],
  });

const cacao = line({
  description: 'Cacao Nesquik 800 Gr',
  unitPriceCents: 1_315_875,
  amountCents: 1_315_875,
  discounts: [{ name: '15% Billeteras Virtuales', amountCents: 197_381 }],
});

describe('el ticket de Diarco', () => {
  it('receipt-reader-E16: los dos renglones del bife quedan en un ítem de 2,060 kg, $ 52.527,95 y $ 7.879,20 de descuento', () => {
    const [item] = mergeLines([bife(1095, 2_792_141, 418_822), bife(965, 2_460_654, 369_098)]);
    expect(item).toMatchObject({
      code: '17637',
      quantityMilli: 2060,
      amountCents: 5_252_795,
      unitPriceCents: 2_549_900,
      discounts: [{ name: beef, amountCents: 787_920 }],
      mergedLineCount: 2,
    });
  });

  it('purchases-E03: lo pagado del cacao, sin descuentos sobre la compra entera, es $ 11.184,94', () => {
    expect(paidAmounts([cacao], [])).toEqual([1_118_494]);
    expect(savingsOf([cacao], [])).toBe(197_381);
  });
});

// Una compra leída de un solo renglón que cierra con lo que dice el QR.
const read: ReadPurchase = {
  store: { tradeName: 'Diarco Barrio', taxId: '30607371799' },
  branch: { number: null, address: null },
  date: '2026-12-06',
  time: '18:54',
  receiptNumber: '02809-00202637',
  lines: [line({ unitPriceCents: 7_708_215, amountCents: 7_708_215 })],
  footerDiscounts: [],
  subtotalCents: null,
  totalCents: 7_708_215,
  unitCount: null,
  flags: [],
};

describe('el QR', () => {
  const qr = {
    taxId: '30607371799',
    date: '2026-12-06',
    receiptNumber: '02809-00202637',
    totalCents: 7_708_215,
  };

  it('receipt-reader-E06: el QR dice $ 77.082,15 y la lectura $ 77.032,15: vale el QR, marcado «según el QR»', () => {
    const fixed = applyQr({ ...read, totalCents: 7_703_215 }, qr);
    expect(fixed.totalCents).toBe(7_708_215);
    expect(fixed.flags).toEqual([{ field: 'totalCents', reason: 'per-qr' }]);
    expect(checkPurchase(fixed, { toleranceCents: 10_000, today: '2026-12-08' }).closes).toBe(
      false,
    );
  });

  it('lo que no se leyó y trae el QR se completa con el QR, marcado según el QR y no como sin leer', () => {
    const fixed = applyQr(
      {
        ...read,
        store: { tradeName: 'Diarco Barrio', taxId: null },
        flags: [{ field: 'store.taxId', reason: 'unread' }],
      },
      qr,
    );
    expect(fixed.store.taxId).toBe('30607371799');
    expect(fixed.flags).toEqual([{ field: 'store.taxId', reason: 'per-qr' }]);
  });

  it('receipt-reader-E07: sin QR, o con uno que coincide, se sigue sin él', () => {
    expect(applyQr(read, null)).toBe(read);
    expect(applyQr(read, qr)).toEqual(read);
  });
});

describe('juntar renglones', () => {
  const cola = { description: 'Coca Cola', code: '7790895000997', codeKind: 'barcode' as const };

  it('receipt-reader-E17: dos Coca Cola del mismo código a $ 4.499,00 y $ 4.999,00 quedan como dos ítems', () => {
    const items = mergeLines([
      line({ ...cola, unitPriceCents: 449_900, amountCents: 449_900 }),
      line({ ...cola, unitPriceCents: 499_900, amountCents: 499_900 }),
    ]);
    expect(items).toHaveLength(2);
  });

  it('receipt-reader-E18: 2 yogures y una anulación de 1 del mismo código y precio dan un ítem de 1 yogur', () => {
    const yogurt = { description: 'Yogur', code: '123', codeKind: 'internal' as const };
    const items = mergeLines([
      line({ ...yogurt, quantityMilli: 2000, unitPriceCents: 1000, amountCents: 2000 }),
      line({
        ...yogurt,
        description: 'Anulación Yogur',
        quantityMilli: -1000,
        unitPriceCents: 1000,
        amountCents: -1000,
      }),
    ]);
    expect(items).toMatchObject([{ quantityMilli: 1000, amountCents: 1000, mergedLineCount: 2 }]);
  });

  it('receipt-reader-E19: una anulación que deja el ítem en cero no se guarda; una sin de dónde restar queda en negativo', () => {
    const one = { description: 'Pan', code: null, unitPriceCents: 500 };
    expect(
      mergeLines([
        line({ ...one, amountCents: 500 }),
        line({ ...one, quantityMilli: -1000, amountCents: -500 }),
      ]),
    ).toEqual([]);
    expect(mergeLines([line({ ...one, quantityMilli: -1000, amountCents: -500 })])).toMatchObject([
      { amountCents: -500, mergedLineCount: 1 },
    ]);
  });

  it('receipt-reader-E20: «Bolsa $ 50» es un ítem común de 1 un. a $ 50,00', () => {
    expect(
      mergeLines([line({ description: 'Bolsa', unitPriceCents: 5000, amountCents: 5000 })]),
    ).toMatchObject([
      { description: 'Bolsa', quantityMilli: 1000, unit: 'unit', amountCents: 5000 },
    ]);
  });

  it('ante la duda son distintos: un renglón con algo sin leer no se junta', () => {
    const blurry = line({ description: 'Pan', unitPriceCents: null });
    expect(mergeLines([blurry, blurry])).toHaveLength(2);
    expect(mergeLines([line({ description: null }), line({ description: null })])).toHaveLength(2);
  });

  it('los descuentos de nombres distintos quedan aparte al juntar', () => {
    const [item] = mergeLines([
      line({ discounts: [{ name: 'A', amountCents: 10 }] }),
      line({
        discounts: [
          { name: 'B', amountCents: 20 },
          { name: 'A', amountCents: 5 },
        ],
      }),
    ]);
    expect(item?.discounts).toEqual([
      { name: 'A', amountCents: 15 },
      { name: 'B', amountCents: 20 },
    ]);
  });
});

describe('lo pagado (04 · R1.2)', () => {
  it('purchases-E04: dos ítems de $ 6.000 y $ 4.000 con un cupón de $ 1.000 sobre la compra entera pagan $ 5.400,00 y $ 3.600,00', () => {
    const items = mergeLines([
      line({ description: 'A', unitPriceCents: 600_000, amountCents: 600_000 }),
      line({ description: 'B', unitPriceCents: 400_000, amountCents: 400_000 }),
    ]);
    const coupon = [{ name: 'Cupón', amountCents: 100_000 }];
    expect(paidAmounts(items, coupon)).toEqual([540_000, 360_000]);
    expect(savingsOf(items, coupon)).toBe(100_000);
  });

  it('un ítem en negativo no se lleva parte del descuento de la compra entera', () => {
    const items = mergeLines([
      line({ description: 'A', unitPriceCents: 1000, amountCents: 1000 }),
      line({ description: 'B', quantityMilli: -1000, unitPriceCents: 300, amountCents: -300 }),
    ]);
    expect(paidAmounts(items, [{ name: 'Cupón', amountCents: 100 }])).toEqual([900, -300]);
  });

  it('lo que no se leyó cuenta como cero en las sumas, nunca como un valor supuesto', () => {
    const unread = line({ amountCents: null, discounts: [{ name: 'A', amountCents: null }] });
    const read = line({ discounts: [{ name: 'A', amountCents: 10 }] });
    expect(paidAmounts([unread, read], [{ name: 'Cupón', amountCents: null }])).toEqual([0, 90]);
    expect(
      mergeLines([read, read, line({ discounts: [{ name: 'A', amountCents: null }] })]),
    ).toMatchObject([{ discounts: [{ name: 'A', amountCents: 20 }], mergedLineCount: 3 }]);
    expect(
      mergeLines([line({ discounts: [{ name: 'A', amountCents: null }] }), read]),
    ).toMatchObject([{ discounts: [{ name: 'A', amountCents: 10 }] }]);
  });
});
