// Los controles de un ticket leído, juntar renglones, lo pagado y el ahorro (02 · R3, R4; 04 · R1.2,
// R1.3), con el ticket de Diarco Barrio del 06/12/2026 ya convertido y sus variantes.
import { describe, expect, it } from 'vitest';
import type { ReadLine, ReadPurchase } from '../contracts/receipt-reader.ts';
import { diarcoRead as diarco, line } from '../testing/index.ts';
import {
  balanceOf,
  checkPurchase,
  isDoubtfulDate,
  lineMatches,
  splitFooterDiscounts,
  unitsMatch,
} from './index.ts';

const wallets = '15% Billeteras Virtuales';

const diarcoLines = diarco.lines;

const options = { toleranceCents: 10_000, today: '2026-12-08' };
const check = (change: Partial<ReadPurchase> = {}) =>
  checkPurchase({ ...diarco, ...change }, options);
const reasons = (change: Partial<ReadPurchase> = {}) =>
  check(change).flags.map((flag) => `${flag.field} ${flag.reason}`);

describe('el ticket de Diarco', () => {
  it('receipt-reader-E08: cierra: renglones menos descuentos dan el total impreso, sin usar el subtotal', () => {
    const result = check();
    expect(result.balance).toEqual({
      linesTotalCents: 8_909_701,
      discountsTotalCents: 1_201_486,
      calculatedCents: 7_708_215,
      differenceCents: 0,
      isBalanced: true,
    });
    expect(result.flags).toEqual([]);
    expect(result.closes).toBe(true);
    expect(result.items).toHaveLength(5);
    expect(result.purchaseDiscounts).toEqual([]);
  });

  it('receipt-reader-E12: el pie con «15 % Billeteras Virtuales», igual a la suma de sus renglones, no se resta de nuevo', () => {
    expect(splitFooterDiscounts(diarcoLines, diarco.footerDiscounts)).toEqual({
      purchaseDiscounts: [],
      purchaseIndexes: [],
      mismatched: [],
    });
  });
});

describe('los controles', () => {
  it('receipt-reader-E09: un renglón 3 × $ 2.597,87 que dice $ 7.493,61 queda marcado y el ticket no cierra solo', () => {
    const lines = diarcoLines.map((each, index) =>
      index === 4 ? { ...each, amountCents: 749_361 } : each,
    );
    expect(reasons({ lines, totalCents: 7_678_215 })).toEqual([
      'lines.4.amountCents line-mismatch',
    ]);
    expect(
      lineMatches(line({ quantityMilli: 1095, unitPriceCents: 2_549_900, amountCents: 2_792_141 })),
    ).toBe(true);
  });

  it('un renglón juntado tolera un centavo por renglón; uno sin leer no se marca de nuevo', () => {
    const bife = { quantityMilli: 2060, unitPriceCents: 2_549_900, amountCents: 5_252_795 };
    expect(lineMatches(line(bife), 2)).toBe(true);
    expect(lineMatches(line({ ...bife, amountCents: 5_252_797 }), 2)).toBe(false);
    expect(lineMatches(line({ unitPriceCents: null }))).toBe(true);
  });

  it('receipt-reader-E10: un ticket que dice 9 unidades y cuyos renglones dan 8 marca la cantidad de unidades', () => {
    expect(reasons({ unitCount: 8 })).toEqual(['unitCount unit-count']);
    expect(unitsMatch(diarcoLines, null)).toBe(true);
    expect(unitsMatch([line({ quantityMilli: null })], 3)).toBe(true);
  });

  it('receipt-reader-E11: un ticket que no cierra por $ 250 con la tolerancia en $ 100 no cierra por $ 250,00', () => {
    const result = check({ totalCents: 7_733_215 });
    expect(result.balance).toMatchObject({ differenceCents: 25_000, isBalanced: false });
    expect(result.flags).toEqual([{ field: 'totalCents', reason: 'not-balanced' }]);
    expect(result.closes).toBe(false);
    expect(check({ totalCents: 7_718_215 }).closes).toBe(true);
  });

  it('receipt-reader-E13: un «Cupón $ 500» del pie que no está en ningún renglón es sobre la compra entera y se resta', () => {
    const footerDiscounts = [...diarco.footerDiscounts, { name: 'Cupón', amountCents: 50_000 }];
    const result = check({ footerDiscounts, totalCents: 7_658_215 });
    expect(result.purchaseDiscounts).toEqual([{ name: 'Cupón', amountCents: 50_000 }]);
    expect(result.closes).toBe(true);
  });

  it('un descuento del pie que está en los renglones pero no suma lo mismo se marca', () => {
    const footerDiscounts = [{ name: wallets, amountCents: 413_500 }, diarco.footerDiscounts[1]];
    expect(
      reasons({ footerDiscounts: footerDiscounts as ReadPurchase['footerDiscounts'] }),
    ).toEqual(['footerDiscounts.0.amountCents footer-discount']);
    // Sin nombre, no se sabe de qué renglones es: va sobre la compra entera.
    expect(splitFooterDiscounts(diarcoLines, [{ name: null, amountCents: 100 }])).toEqual({
      purchaseDiscounts: [{ name: null, amountCents: 100 }],
      purchaseIndexes: [0],
      mismatched: [],
    });
  });

  it('receipt-reader-E14: sin fecha, la fecha queda marcada y el ticket no se guarda solo aunque cierre', () => {
    expect(reasons({ date: null })).toEqual(['date missing']);
    expect(reasons({ store: { tradeName: null, taxId: null } })).toEqual(['store missing']);
    expect(check({ totalCents: null }).flags).toEqual([{ field: 'totalCents', reason: 'missing' }]);
  });

  it('receipt-reader-E27: con hoy 08/12/2026, el 06/12/2025 es una fecha dudosa y el 06/12/2026 no', () => {
    expect(reasons({ date: '2025-12-06' })).toEqual(['date doubtful-date']);
    expect(isDoubtfulDate('2025-12-08', '2026-12-08')).toBe(false);
    expect(isDoubtfulDate('2026-12-08', '2026-12-08')).toBe(false);
  });

  it('receipt-upload-E39: con hoy 08/12/2026, una fecha 08/12/2027 que cierra queda marcada', () => {
    expect(reasons({ date: '2027-12-08' })).toEqual(['date doubtful-date']);
  });

  it('lo marcado en la lectura sigue marcado', () => {
    const flags = [{ field: 'time', reason: 'unread' as const }];
    expect(check({ time: null, flags }).flags).toEqual(flags);
  });

  it('un renglón o un descuento sin leer suma cero; un descuento de renglón sin nombre no resume ninguno del pie', () => {
    const lines = [
      line({ amountCents: null, discounts: [{ name: null, amountCents: 5 }] }),
      line({ discounts: [{ name: 'A', amountCents: null }] }),
    ];
    expect(balanceOf(lines, [], 95, 0)).toMatchObject({ linesTotalCents: 100, isBalanced: true });
    expect(splitFooterDiscounts(lines, [{ name: 'A', amountCents: 0 }])).toEqual({
      purchaseDiscounts: [],
      purchaseIndexes: [],
      mismatched: [],
    });
  });

  it('el cierre sin total no se sabe', () => {
    expect(balanceOf(diarcoLines, [], null, 100)).toMatchObject({
      differenceCents: null,
      isBalanced: false,
    });
  });
});
