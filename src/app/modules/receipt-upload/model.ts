// La fachada del módulo receipt-upload para la vista (ADR-005): la cámara, los tickets en curso, el
// canal que pide el marco, la revisión y sus textos.

export { duplicateTexts } from './duplicate/texts.ts';
export { type DuplicateModel, useDuplicate } from './duplicate/useDuplicate.ts';
export type { DuplicateRow, DuplicateView } from './duplicate/view.ts';
export type { FieldName } from './review/edit.ts';
export type { FormKind } from './review/form.ts';
export type { SheetInput } from './review/sheet.ts';
export { reviewTexts } from './review/texts.ts';
export type { FinishModel } from './review/useFinish.ts';
export { type ReviewModel, type SheetModel, useReview } from './review/useReview.ts';
export type { StorePickerModel, StoreRow } from './review/useStorePicker.ts';
export type { Chip, LineView, ReviewView } from './review/view.ts';
export type { Card, CardAction, StepState } from './rules.ts';
export { texts } from './texts.ts';
export { type CameraModel, useCamera } from './useCamera.ts';
export { type PendingModel, usePendingReceipts } from './usePendingReceipts.ts';
export { useReceiptChannel } from './useReceiptChannel.ts';
