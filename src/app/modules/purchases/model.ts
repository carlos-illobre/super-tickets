// La fachada del módulo purchases para la vista (ADR-005): por ahora, el detalle de una compra con
// «Ver ticket» y sus textos.

export type { DiscountLine, Fact, ItemView, PurchaseView } from './rules.ts';
export { texts } from './texts.ts';
export { type PurchaseModel, usePurchase } from './usePurchase.ts';
export type { ReceiptModel } from './useReceipt.ts';
