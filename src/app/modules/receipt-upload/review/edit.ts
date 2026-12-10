// Corregir lo leído en la revisión (03 · R4.3), sin tecnología: cada cambio deja el borrador nuevo y
// le saca las marcas de lo que Carlos corrigió (un dato tocado ya no está «sin leer» ni «según el
// QR»). Los controles se vuelven a hacer con el borrador (view.ts).
import { classifyCode } from '@super-tickets/shared/barcode';
import type { Flag, ReadLine } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';

export type Discount = ReviewDraft['footerDiscounts'][number];

// Los datos sueltos que se corrigen en una hoja.
export type FieldName = 'branch' | 'date' | 'time' | 'receiptNumber' | 'totalCents';

const isOf = (prefix: string) => (flag: Flag) =>
  flag.field === prefix || flag.field.startsWith(`${prefix}.`);

const without = (flags: readonly Flag[], prefix: string) =>
  flags.filter((flag) => !isOf(prefix)(flag));

export type FieldValue =
  | { field: 'branch'; number: string | null; address: string | null }
  | { field: 'date' | 'time' | 'receiptNumber'; value: string | null }
  | { field: 'totalCents'; value: number };

export function setField(draft: ReviewDraft, change: FieldValue): ReviewDraft {
  const flags = without(draft.flags, change.field);
  if (change.field === 'branch')
    return { ...draft, flags, branch: { number: change.number, address: change.address } };
  return { ...draft, flags, [change.field]: change.value };
}

// El comercio elegido de la lista o uno nuevo sin CUIT (05 · R1.4): ya no está marcado.
export type StorePick = { id: string | null; name: string; taxId: string | null };

export const setStore = (draft: ReviewDraft, pick: StorePick): ReviewDraft => ({
  ...draft,
  flags: without(draft.flags, 'store'),
  storeId: pick.id,
  store: { tradeName: pick.name, taxId: pick.taxId },
});

// El código dice si es de barras o interno (02 · R4.5).
export const codeKindOf = (code: string | null) => (code === null ? null : classifyCode(code).kind);

// Un renglón corregido, o uno nuevo al final.
export function setLine(draft: ReviewDraft, index: number | null, line: ReadLine): ReviewDraft {
  if (index === null) return { ...draft, lines: [...draft.lines, line] };
  return {
    ...draft,
    flags: without(draft.flags, `lines.${index}`),
    lines: draft.lines.map((each, at) => (at === index ? line : each)),
  };
}

type List = 'lines' | 'footerDiscounts';

// Al quitar uno de la lista, sus marcas se van y las de los que siguen se corren uno para arriba.
function flagsWithout(flags: readonly Flag[], list: List, index: number): Flag[] {
  const pattern = new RegExp(`^${list}\\.(\\d+)(.*)$`);
  return without(flags, `${list}.${index}`).map((flag) => {
    const [, at, rest] = pattern.exec(flag.field) ?? [];
    return at === undefined || Number(at) < index
      ? flag
      : { ...flag, field: `${list}.${Number(at) - 1}${rest}` };
  });
}

export const removeLine = (draft: ReviewDraft, index: number): ReviewDraft => ({
  ...draft,
  flags: flagsWithout(draft.flags, 'lines', index),
  lines: draft.lines.filter((_, at) => at !== index),
});

// Un descuento sobre la compra entera es un descuento del pie que no está en ningún renglón.
export function setFooterDiscount(
  draft: ReviewDraft,
  index: number | null,
  discount: Discount,
): ReviewDraft {
  if (index === null) return { ...draft, footerDiscounts: [...draft.footerDiscounts, discount] };
  return {
    ...draft,
    flags: without(draft.flags, `footerDiscounts.${index}`),
    footerDiscounts: draft.footerDiscounts.map((each, at) => (at === index ? discount : each)),
  };
}

export const removeFooterDiscount = (draft: ReviewDraft, index: number): ReviewDraft => ({
  ...draft,
  flags: flagsWithout(draft.flags, 'footerDiscounts', index),
  footerDiscounts: draft.footerDiscounts.filter((_, at) => at !== index),
});
