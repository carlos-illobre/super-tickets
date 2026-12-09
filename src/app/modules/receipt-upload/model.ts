// La fachada del módulo receipt-upload para la vista (ADR-005): la cámara, los tickets en curso, el
// canal que pide el marco y sus textos.

export type { Card, CardAction, StepState } from './rules.ts';
export { texts } from './texts.ts';
export { type CameraModel, useCamera } from './useCamera.ts';
export { type PendingModel, usePendingReceipts } from './usePendingReceipts.ts';
export { useReceiptChannel } from './useReceiptChannel.ts';
