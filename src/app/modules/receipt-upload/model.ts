// La fachada del módulo receipt-upload para la vista (ADR-005): lo que viene con el arranque, el
// botón «Cargar ticket», los tickets en curso y el canal que pide el marco. La cámara, la revisión y
// un repetido tienen su propia fachada en su carpeta, para bajarse recién al abrirlos.
export type { Card, CardAction, StepState } from './rules.ts';
export { texts } from './texts.ts';
export { type PendingModel, usePendingReceipts } from './usePendingReceipts.ts';
export { useReceiptChannel } from './useReceiptChannel.ts';
