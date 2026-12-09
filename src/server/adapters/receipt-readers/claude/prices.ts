// Los precios de cada modelo que puede leer los tickets, en millonésimas de dólar por millón de
// tokens (ADR-010). Un modelo que no está acá no arranca el servidor: nunca se muestra un costo
// inventado. Si cambian los precios de la API, se cambian acá; las lecturas hechas guardan su costo.
import type { PriceTable } from '@carlos-illobre/ai-extract';

export const prices: PriceTable = {
  // US$ 0,10 y US$ 0,50 hasta 100.000 tokens de entrada; US$ 0,50 y US$ 2,50 si el pedido tiene
  // más (un ticket nunca llega). Sin respaldo del lado del servidor.
  'claude-haiku-5-5': {
    rates: { input: 100_000, output: 500_000, cacheWrite: 125_000, cacheRead: 10_000 },
    longPrompt: {
      aboveInputTokens: 100_000,
      rates: { input: 500_000, output: 2_500_000, cacheWrite: 625_000, cacheRead: 50_000 },
    },
    fallbacks: false,
  },
  'claude-sonnet-5-5': {
    rates: { input: 2_000_000, output: 10_000_000, cacheWrite: 2_500_000, cacheRead: 100_000 },
    longPrompt: null,
    fallbacks: true,
  },
  'claude-opus-5-5': {
    rates: { input: 4_000_000, output: 20_000_000, cacheWrite: 5_000_000, cacheRead: 200_000 },
    longPrompt: null,
    fallbacks: true,
  },
};
