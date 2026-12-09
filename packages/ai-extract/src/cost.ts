// Lo que costó un pedido, con el uso que devuelve la respuesta y una tabla de precios por modelo, en
// millonésimas de dólar (ADR-010). El pensamiento viene contado en los tokens de salida.
export type Rates = {
  /** Millonésimas de dólar por millón de tokens. */
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
};

export type ModelPrice = {
  rates: Rates;
  /** El precio cuando el pedido pasa de cierta cantidad de tokens de entrada, si el modelo lo tiene. */
  longPrompt: { aboveInputTokens: number; rates: Rates } | null;
  /** Si el modelo acepta el respaldo del lado del servidor ante un rechazo. */
  fallbacks: boolean;
};

export type PriceTable = Readonly<Record<string, ModelPrice>>;

export type Usage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

/** Un tramo de `usage.iterations`: el modelo que lo corrió (nulo si es el pedido) y su uso. */
export type Iteration = Usage & { model?: string | null };

/** Lo que costó un uso con el precio de un modelo, sin redondear. */
export function usageCost(usage: Usage, price: ModelPrice): number {
  const written = usage.cache_creation_input_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  const prompt = usage.input_tokens + written + read;
  const long = price.longPrompt;
  const rates = long !== null && prompt > long.aboveInputTokens ? long.rates : price.rates;
  const total =
    usage.input_tokens * rates.input +
    written * rates.cacheWrite +
    read * rates.cacheRead +
    usage.output_tokens * rates.output;
  return total / 1_000_000;
}

/**
 * El costo de una respuesta en millonésimas de dólar, redondeado. Con tramos (`usage.iterations`,
 * cuando respondió el modelo de respaldo), cada uno con el precio de su modelo; un modelo de
 * respaldo sin precio conocido se cobra con el más caro de la tabla, para no mostrar de menos.
 */
export function responseCost(
  usage: Usage,
  iterations: readonly Iteration[] | null,
  model: string,
  prices: PriceTable,
): number {
  if (iterations === null || iterations.length === 0) {
    return Math.round(usageCost(usage, priceOf(model, prices)));
  }
  const total = iterations.reduce(
    (sum, iteration) => sum + usageCost(iteration, priceOf(iteration.model ?? model, prices)),
    0,
  );
  return Math.round(total);
}

function priceOf(model: string, prices: PriceTable): ModelPrice {
  const known = prices[model];
  if (known !== undefined) return known;
  const all = Object.values(prices);
  return all.reduce((dearest, price) =>
    price.rates.output > dearest.rates.output ? price : dearest,
  );
}
