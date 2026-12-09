// Lo leído contra lo esperado, dato por dato (10 · R2; diseño de reader-comparison, «Cuentas»): el
// CUIT, la fecha, la hora, el número y el total; por renglón, el código, la cantidad, el precio
// unitario, el importe y los descuentos; y los descuentos del pie. Los renglones se emparejan por
// orden. Los nombres se comparan sin mayúsculas, acentos, espacios ni signos (el nombre limpio no
// se compara). Un dato vacío y marcado cuenta como no acertado, y aparte como no leído.
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import type { ExpectedPurchase } from './test-set.ts';

type Discounts = readonly { name: string | null; amountCents: number | null }[];
type Field = [field: string, value: unknown];

export type FieldError = { field: string; expected: unknown; read: unknown };
export type Comparison = { total: number; right: number; unread: number; errors: FieldError[] };

export const sameName = (name: string | null) =>
  name === null
    ? null
    : name
        .normalize('NFD')
        .toLowerCase()
        .replace(/[^a-z0-9%]/g, '');

const discountsText = (list: Discounts) =>
  list.map((each) => `${sameName(each.name)} ${each.amountCents}`).join(' · ');

type Comparable = Pick<ReadPurchase, 'date' | 'time' | 'receiptNumber' | 'totalCents'> & {
  store: { taxId: string | null };
  lines: readonly {
    code: string | null;
    quantityMilli: number | null;
    unitPriceCents: number | null;
    amountCents: number | null;
    discounts: Discounts;
  }[];
  footerDiscounts: Discounts;
};

function fieldsOf(purchase: Comparable, lineCount: number): Field[] {
  const fields: Field[] = [
    ['store.taxId', purchase.store.taxId],
    ['date', purchase.date],
    ['time', purchase.time],
    ['receiptNumber', purchase.receiptNumber],
    ['totalCents', purchase.totalCents],
    ['footerDiscounts', discountsText(purchase.footerDiscounts)],
  ];
  for (let index = 0; index < lineCount; index++) {
    const line = purchase.lines[index];
    const at = `lines.${index}`;
    fields.push(
      [`${at}.code`, line?.code],
      [`${at}.quantityMilli`, line?.quantityMilli],
      [`${at}.unitPriceCents`, line?.unitPriceCents],
      [`${at}.amountCents`, line?.amountCents],
      [`${at}.discounts`, line && discountsText(line.discounts)],
    );
  }
  return fields;
}

export function compareReading(expected: ExpectedPurchase, read: ReadPurchase): Comparison {
  const lineCount = Math.max(expected.lines.length, read.lines.length);
  const unreadFields = new Set(read.flags.filter((f) => f.reason === 'unread').map((f) => f.field));
  const readFields = new Map(fieldsOf(read, lineCount));
  const errors: FieldError[] = [];
  let unread = 0;
  for (const [field, value] of fieldsOf(expected, lineCount)) {
    const got = readFields.get(field);
    if (got === value) continue;
    if (got === null && unreadFields.has(field)) unread += 1;
    errors.push({ field, expected: value, read: got });
  }
  const total = readFields.size;
  return { total, right: total - errors.length, unread, errors };
}
