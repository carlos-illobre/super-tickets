// Los descuentos del pie (02 · R3.4): el bloque «Descuentos» resume los de los renglones y no se
// resta otra vez. Uno que no está en ningún renglón es sobre la compra entera; uno que está pero no
// suma lo mismo, se marca. Los nombres se comparan normalizados, y el del pie puede venir cortado
// («… Vacuna Selecc» por «… Vacuna Seleccionada»).
import type { ReadLine, ReadPurchase } from '../contracts/receipt-reader.ts';
import { normalizeText } from '../text/index.ts';

export type Discount = ReadPurchase['footerDiscounts'][number];

const sameName = (footer: string, line: string) =>
  footer === line || line.startsWith(footer) || footer.startsWith(line);

// La suma de los descuentos de los renglones, por nombre normalizado.
function lineTotals(lines: readonly ReadLine[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const discount of lines.flatMap((line) => line.discounts)) {
    if (discount.name === null) continue;
    const key = normalizeText(discount.name);
    totals.set(key, (totals.get(key) ?? 0) + (discount.amountCents ?? 0));
  }
  return totals;
}

export function splitFooterDiscounts(
  lines: readonly ReadLine[],
  footer: readonly Discount[],
): { purchaseDiscounts: Discount[]; purchaseIndexes: number[]; mismatched: number[] } {
  const totals = [...lineTotals(lines)];
  const purchaseDiscounts: Discount[] = [];
  // Dónde está en el pie cada uno de la compra entera, para corregirlo.
  const purchaseIndexes: number[] = [];
  const mismatched: number[] = [];
  footer.forEach((discount, index) => {
    const key = discount.name === null ? null : normalizeText(discount.name);
    const found = key === null ? undefined : totals.find(([name]) => sameName(key, name));
    if (found === undefined) {
      purchaseDiscounts.push(discount);
      purchaseIndexes.push(index);
    } else if (discount.amountCents !== null && discount.amountCents !== found[1])
      mismatched.push(index);
  });
  return { purchaseDiscounts, purchaseIndexes, mismatched };
}
