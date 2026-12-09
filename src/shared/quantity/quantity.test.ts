// Las cantidades en milésimas (ADR-004) y el importe de un renglón.
import { describe, expect, it } from 'vitest';
import { amountOf, parseQuantity } from './index.ts';

describe('parseQuantity', () => {
  it('lee la cantidad del ticket en milésimas', () => {
    expect(parseQuantity('1,095')).toBe(1_095);
    expect(parseQuantity('0,965')).toBe(965);
    expect(parseQuantity('3')).toBe(3_000);
    expect(parseQuantity('2,06')).toBe(2_060);
    expect(parseQuantity('1.234,5')).toBe(1_234_500);
  });

  it('no inventa: lo que no es una cantidad queda sin leer', () => {
    for (const text of ['', 'x', '1,0005', '-1', '1,2,3'])
      expect(parseQuantity(text)).toBeUndefined();
  });
});

describe('amountOf', () => {
  it('cantidad por precio unitario, redondeado al centavo como el ticket', () => {
    // El bife de chorizo del ticket de Diarco: 1,095 kg y 0,965 kg a $ 25.499,00.
    expect(amountOf(1_095, 2_549_900)).toBe(2_792_141);
    expect(amountOf(965, 2_549_900)).toBe(2_460_654);
    expect(amountOf(3_000, 259_787)).toBe(779_361);
    expect(amountOf(1_000, -197_381)).toBe(-197_381);
    expect(amountOf(500, -3)).toBe(-2);
  });
});
