// Las cuentas con pesos en centavos enteros (ADR-004).
import { describe, expect, it } from 'vitest';
import { parseMoney, splitCents, sumCents } from './index.ts';

describe('parseMoney', () => {
  it('lee los importes como los imprime el ticket, en centavos', () => {
    expect(parseMoney('27.921,41')).toBe(2_792_141);
    expect(parseMoney('$ 77.082,15')).toBe(7_708_215);
    expect(parseMoney('13158,75')).toBe(1_315_875);
    expect(parseMoney('4.499')).toBe(449_900);
    expect(parseMoney('0,5')).toBe(50);
    expect(parseMoney('−$ 1.973,81')).toBe(-197_381);
    expect(parseMoney('-1.973,81')).toBe(-197_381);
  });

  it('lee los descuentos como los imprime Diarco: punto decimal y el signo al final', () => {
    expect(parseMoney('1973.81-')).toBe(-197_381);
    expect(parseMoney('4135,66-')).toBe(-413_566);
    expect(parseMoney('12014,86')).toBe(1_201_486);
    expect(parseMoney('992.81')).toBe(99_281);
    expect(parseMoney('$ 1.973,81 -')).toBe(-197_381);
  });

  it('no inventa: lo que no es un importe queda sin leer', () => {
    for (const text of ['', 'abc', '1,234', '1.23,45', '12,3,4', '$', '1.2345,00', '-1,00-', '1.2'])
      expect(parseMoney(text)).toBeUndefined();
  });
});

describe('sumCents', () => {
  it('suma enteros sin perder centavos', () => {
    expect(sumCents([1_315_875, 2_792_141, 2_460_654])).toBe(6_568_670);
    expect(sumCents([])).toBe(0);
  });
});

describe('splitCents', () => {
  it('reparte un importe según los pesos sin perder ni sumar un centavo', () => {
    expect(splitCents(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(splitCents(1_000, [3, 1])).toEqual([750, 250]);
    expect(splitCents(-100, [1, 1, 1])).toEqual([-34, -33, -33]);
    expect(splitCents(7, [0, 0])).toEqual([4, 3]);
    expect(splitCents(0, [5, 7])).toEqual([0, 0]);
  });

  it('cada parte es proporcional: el resto va a las de mayor fracción', () => {
    const parts = splitCents(1_201_486, [1_315_875, 2_792_141, 2_460_654, 899_800]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(1_201_486);
    expect(parts).toEqual([211_691, 449_184, 395_856, 144_755]);
  });

  it('sin partes no hay reparto', () => {
    expect(splitCents(100, [])).toEqual([]);
  });
});
