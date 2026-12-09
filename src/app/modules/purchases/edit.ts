// Corregir una compra guardada con las mismas hojas que la revisión (04 · R4.1; 03 · R4.3), sin
// tecnología: la compra como borrador de la revisión, y lo que Carlos escribió en una hoja como el
// cambio que se manda al servidor.
import type { PurchaseChange, PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import type { ReviewDraft } from '@supermercado/shared/contracts/receipt-upload';
import { type Form, reviewTexts } from '../receipt-upload/index.ts';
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
const required: Record<string, string> = {
  [reviewTexts.dateEmpty]: texts.dateRequired,
  [reviewTexts.totalEmpty]: texts.totalRequired,
};
export const errorOf = (error: string) => required[error] ?? error;

// El cambio de una hoja de un dato suelto, con el borrador como quedó.
export function changeOf(form: Form & { kind: 'field' }, next: ReviewDraft): PurchaseChange {
  if (form.field === 'branch')
    return { kind: 'branch', number: next.branch.number, address: next.branch.address };
  if (form.field === 'totalCents') return { kind: 'total', value: next.totalCents };
  if (form.field === 'date') return { kind: 'date', value: next.date };
  return { kind: form.field, value: next[form.field] };
}
