// Los pesos en centavos enteros (ADR-004): leer un importe como lo imprime un ticket, sumar y
// repartir sin perder centavos. Nunca en coma flotante: «$ 27.921,41» es 2792141.

// Con signo (también el «−» tipográfico), con o sin «$», punto de miles opcional y hasta dos
// decimales con coma.
const amount = /^([-−])?\s*(?:\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

// El importe en centavos, o nada si el texto no es un importe: lo que no se lee no se inventa.
export function parseMoney(text: string): number | undefined {
  const found = amount.exec(text.trim());
  if (!found) return undefined;
  const [, sign, whole = '', decimals = ''] = found;
  const cents = Number(whole.replaceAll('.', '')) * 100 + Number(decimals.padEnd(2, '0'));
  return sign ? -cents : cents;
}

export const sumCents = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

// Reparte `total` en partes proporcionales a `weights`, que suman exactamente `total`: cada parte
// se redondea hacia abajo y los centavos que sobran van, de a uno, a las de mayor resto. Con pesos
// todos en cero, reparte en partes iguales.
export function splitCents(total: number, weights: readonly number[]): number[] {
  if (weights.length === 0) return [];
  const sign = total < 0 ? -1 : 1;
  const whole = Math.abs(total);
  const weightSum = sumCents(weights);
  const used = weightSum === 0 ? weights.map(() => 1) : weights;
  const usedSum = weightSum === 0 ? weights.length : weightSum;
  const exact = used.map((weight) => (whole * weight) / usedSum);
  const parts = exact.map(Math.floor);
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  const extra = new Set(order.slice(0, whole - sumCents(parts)).map(({ index }) => index));
  // `|| 0`: un cero negativo es cero.
  return parts.map((part, index) => sign * (part + (extra.has(index) ? 1 : 0)) || 0);
}
