// Juntar los renglones del mismo producto en un ítem (02 · R4.1, R4.2), después de los controles:
// mismo código, misma descripción y mismo precio unitario; se suman la cantidad, el importe y los
// descuentos. Una anulación (en negativo) resta del ítem con el mismo código y precio; si lo deja en
// cero, el ítem no queda. Ante la duda (algo sin leer), son distintos.
import type { ReadLine } from '../contracts/receipt-reader.ts';
import type { Discount } from './footer.ts';

// Un ítem: un renglón o varios juntados; cuántos, para la tolerancia de 04 · R4.2.
export type ReceiptItem = ReadLine & { mergedLineCount: number };

const known = (line: ReadLine) =>
  line.description !== null &&
  line.quantityMilli !== null &&
  line.unitPriceCents !== null &&
  line.amountCents !== null;

const isReturn = (line: ReadLine) => (line.amountCents as number) < 0;

// Lo que tienen que compartir dos renglones para juntarse; una anulación, sin la descripción si
// trae código.
const keyOf = (line: ReadLine, forReturn: boolean) =>
  JSON.stringify([
    line.code,
    forReturn && line.code !== null ? null : line.description,
    line.unitPriceCents,
  ]);

function addDiscounts(into: Discount[], more: readonly Discount[]): Discount[] {
  const result = into.map((each) => ({ ...each }));
  for (const discount of more) {
    const same = result.find((each) => each.name === discount.name);
    if (same) same.amountCents = (same.amountCents ?? 0) + (discount.amountCents ?? 0);
    else result.push({ ...discount });
  }
  return result;
}

function join(item: ReceiptItem, line: ReadLine): void {
  item.quantityMilli = (item.quantityMilli as number) + (line.quantityMilli as number);
  item.amountCents = (item.amountCents as number) + (line.amountCents as number);
  item.discounts = addDiscounts(item.discounts, line.discounts);
  item.mergedLineCount += 1;
}

export function mergeLines(lines: readonly ReadLine[]): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  for (const line of lines) {
    const target = known(line)
      ? items.find(
          (item) =>
            known(item) &&
            !isReturn(item) &&
            keyOf(item, isReturn(line)) === keyOf(line, isReturn(line)),
        )
      : undefined;
    if (target) join(target, line);
    else items.push({ ...line, discounts: addDiscounts([], line.discounts), mergedLineCount: 1 });
  }
  return items.filter((item) => item.amountCents !== 0 || item.quantityMilli !== 0);
}
