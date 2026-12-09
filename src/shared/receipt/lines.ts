// Los controles de cada renglón y de la cantidad de unidades (02 · R3.1, R3.2; 04 · R4.2). Lo que no
// se leyó no se controla: ya está marcado como sin leer.
import type { ReadLine } from '../contracts/receipt-reader.ts';
import { amountOf, thousandths } from '../quantity/index.ts';

type Priced = Pick<ReadLine, 'quantityMilli' | 'unitPriceCents' | 'amountCents'>;

// Cantidad por precio unitario da el importe, con un centavo de diferencia por cada renglón juntado
// (el redondeo de cada uno).
export function lineMatches(line: Priced, mergedLineCount = 1): boolean {
  const { quantityMilli, unitPriceCents, amountCents } = line;
  if (quantityMilli === null || unitPriceCents === null || amountCents === null) return true;
  return Math.abs(amountOf(quantityMilli, unitPriceCents) - amountCents) <= mergedLineCount;
}

// Las unidades por unidad, más una por cada renglón por peso (una anulación resta), tienen que dar
// las que dice el ticket. Si el ticket no las trae, o falta una cantidad, no se controla.
export function unitsMatch(lines: readonly ReadLine[], unitCount: number | null): boolean {
  if (unitCount === null || lines.some((line) => line.quantityMilli === null)) return true;
  const units = lines.reduce((sum, line) => {
    const quantity = line.quantityMilli as number;
    return sum + (line.unit === 'kg' ? Math.sign(quantity) : quantity / thousandths);
  }, 0);
  return units === unitCount;
}
