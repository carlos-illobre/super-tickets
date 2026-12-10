// La fachada del módulo receipt-upload para los demás módulos (ADR-005): Inicio le pasa los tickets
// en curso y los avisos que trajo; el detalle de una compra corrige con las mismas hojas que la
// revisión (04 · R4.1).
import type { Notice, PendingReceipt } from '@super-tickets/shared/contracts/receipt-upload';
import { showNotices } from './notices.ts';
import { pending } from './pending.ts';

export type { FieldName } from './review/edit.ts';
export { type Form, type FormKind, openForm } from './review/form.ts';
export { type SheetModel, sheetModel } from './review/sheet.ts';
export { reviewTexts } from './review/texts.ts';
export { type StorePickerModel, useStorePicker } from './review/useStorePicker.ts';

export function showPending(receipts: readonly PendingReceipt[], notices: readonly Notice[]) {
  pending.set(receipts);
  showNotices(notices);
}
