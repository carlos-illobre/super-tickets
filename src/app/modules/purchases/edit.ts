// Corregir una compra guardada con las mismas hojas que la revisión (04 · R4.1; 03 · R4.3), sin
// tecnología: la compra como borrador de la revisión, y lo que Carlos escribió en una hoja como el
// cambio que se manda al servidor: un dato suelto, un ítem o un descuento sobre la compra entera.
import type {
  ChangeLine,
  PurchaseChange,
  PurchaseDetail,
} from '@super-tickets/shared/contracts/purchases';
import type { ReadLine } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import { type FieldName, type Form, reviewTexts } from '../receipt-upload/review/index.ts';
import { texts } from './texts.ts';

// «383 · Av. San Martín 546»: el número y la dirección. Sin «·», un número solo o una dirección.
function branchParts(branch: string | null) {
  if (branch === null) return { number: null, address: null };
  const [first, ...rest] = branch.split(' · ');
  if (rest.length > 0) return { number: first as string, address: rest.join(' · ') };
  return /^\d+$/.test(branch)
    ? { number: branch, address: null }
    : { number: null, address: branch };
}

export const draftOf = (detail: PurchaseDetail): ReviewDraft => ({
  store: { tradeName: detail.store.name, taxId: null },
  storeId: detail.storeId,
  branch: branchParts(detail.branch),
  date: detail.date,
  time: detail.time,
  receiptNumber: detail.receiptNumber,
  lines: detail.items.map((item) => ({
    description: item.description,
    code: item.code,
    codeKind: null,
    quantityMilli: item.quantityMilli,
    unit: item.unit,
    unitPriceCents: item.unitPriceCents,
    amountCents: item.amountCents,
    discounts: item.discounts,
    cleanName: item.productName,
  })),
  footerDiscounts: detail.purchaseDiscounts,
  subtotalCents: null,
  totalCents: detail.totalCents,
  unitCount: null,
  flags: [],
});

// Lo obligatorio vacío no se guarda y sigue lo de antes (R4.7).
type Discount = ReviewDraft['footerDiscounts'][number];

const required: Record<string, string> = {
  [reviewTexts.dateEmpty]: texts.dateRequired,
  [reviewTexts.totalEmpty]: texts.totalRequired,
};
export const errorOf = (error: string) => required[error] ?? error;

const lineChange = (line: ReadLine): ChangeLine => ({
  description: line.description,
  code: line.code,
  quantityMilli: line.quantityMilli,
  unit: line.unit,
  unitPriceCents: line.unitPriceCents,
  amountCents: line.amountCents,
  discounts: line.discounts,
});

function fieldChange(field: FieldName, next: ReviewDraft): PurchaseChange {
  if (field === 'branch')
    return { kind: 'branch', number: next.branch.number, address: next.branch.address };
  if (field === 'totalCents') return { kind: 'total', value: next.totalCents };
  if (field === 'date') return { kind: 'date', value: next.date };
  return { kind: field, value: next[field] };
}

function lineChangeOf(
  index: number | null,
  before: ReviewDraft,
  next: ReviewDraft,
): PurchaseChange {
  if (index === null) return { kind: 'addItem', line: lineChange(next.lines.at(-1) as ReadLine) };
  if (next.lines.length < before.lines.length) return { kind: 'removeItem', index };
  return { kind: 'item', index, line: lineChange(next.lines[index] as ReadLine) };
}

function discountChangeOf(
  index: number | null,
  before: ReviewDraft,
  next: ReviewDraft,
): PurchaseChange {
  const { footerDiscounts } = next;
  if (index === null)
    return { kind: 'addPurchaseDiscount', discount: footerDiscounts.at(-1) as Discount };
  if (footerDiscounts.length < before.footerDiscounts.length)
    return { kind: 'removePurchaseDiscount', index };
  return { kind: 'purchaseDiscount', index, discount: footerDiscounts[index] as Discount };
}

// El cambio de una hoja, con el borrador de antes y como quedó: «Listo» o «Quitar».
export function changeOf(form: Form, before: ReviewDraft, next: ReviewDraft): PurchaseChange {
  if (form.kind === 'field') return fieldChange(form.field, next);
  if (form.kind === 'line') return lineChangeOf(form.index, before, next);
  return discountChangeOf((form as Form & { kind: 'discount' }).index, before, next);
}
