// La fachada de la revisión para los demás módulos (ADR-005): el detalle de una compra corrige con
// las mismas hojas que la revisión (04 · R4.1). Aparte de index.ts, que viene con el arranque.
export type { FieldName } from './edit.ts';
export { type Form, type FormKind, openForm } from './form.ts';
export { type SheetModel, sheetModel } from './sheet.ts';
export { reviewTexts } from './texts.ts';
export { type StorePickerModel, useStorePicker } from './useStorePicker.ts';
