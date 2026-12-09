import { describe, expect, it } from 'vitest';
import { type ModelPrice, responseCost, usageCost } from './cost.ts';

const small: ModelPrice = {
  rates: { input: 100_000, output: 500_000, cacheWrite: 125_000, cacheRead: 10_000 },
  longPrompt: {
    aboveInputTokens: 100_000,
    rates: { input: 500_000, output: 2_500_000, cacheWrite: 625_000, cacheRead: 50_000 },
  },
  fallbacks: false,
};
const big: ModelPrice = {
  rates: { input: 4_000_000, output: 20_000_000, cacheWrite: 5_000_000, cacheRead: 200_000 },
  longPrompt: null,
  fallbacks: true,
};
const prices = { small, big, again: small };

describe('el costo', () => {
  it('cobra entrada, caché y salida por millón de tokens', () => {
    const usage = {
      input_tokens: 11_000,
      output_tokens: 2_000,
      cache_creation_input_tokens: 1_000,
      cache_read_input_tokens: 10_000,
    };
    expect(usageCost(usage, small)).toBe(1100 + 1000 + 125 + 100);
  });

  it('sin datos de la caché, solo entrada y salida', () => {
    expect(usageCost({ input_tokens: 1_000_000, output_tokens: 0 }, big)).toBe(4_000_000);
    expect(
      usageCost(
        {
          input_tokens: 10,
          output_tokens: 0,
          cache_creation_input_tokens: null,
          cache_read_input_tokens: null,
        },
        big,
      ),
    ).toBe(40);
  });

  it('con un pedido largo usa el segundo tramo de precios', () => {
    expect(usageCost({ input_tokens: 100_000, output_tokens: 0 }, small)).toBe(10_000);
    expect(usageCost({ input_tokens: 100_001, output_tokens: 0 }, small)).toBeCloseTo(50_000.5);
  });

  it('redondea la respuesta entera', () => {
    expect(responseCost({ input_tokens: 15, output_tokens: 1 }, null, 'small', prices)).toBe(2);
    expect(responseCost({ input_tokens: 15, output_tokens: 1 }, [], 'small', prices)).toBe(2);
  });

  it('con tramos, cada uno con el precio de su modelo', () => {
    const iterations = [
      { input_tokens: 1000, output_tokens: 0, model: null },
      { input_tokens: 1000, output_tokens: 0, model: 'small' },
    ];
    const top = { input_tokens: 1000, output_tokens: 0 };
    expect(responseCost(top, iterations, 'big', prices)).toBe(4000 + 100);
  });

  it('un modelo de respaldo sin precio se cobra con el más caro', () => {
    const iterations = [{ input_tokens: 1000, output_tokens: 0, model: 'other' }];
    expect(responseCost({ input_tokens: 0, output_tokens: 0 }, iterations, 'small', prices)).toBe(
      4000,
    );
  });
});
