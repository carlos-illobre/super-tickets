// La fachada del módulo purchases para la vista (ADR-005): la lista del mes y el detalle de una
// compra con «Ver ticket» y sus correcciones, y sus textos.

export type { MonthView, PurchaseRowView } from './list.ts';
export type { DiscountLine, Fact, FieldFact, ItemView, PurchaseView } from './rules.ts';
export { texts } from './texts.ts';
export { type PurchaseModel, type RemoveModel, usePurchase } from './usePurchase.ts';
export { type PurchasesModel, usePurchases } from './usePurchases.ts';
export type { ReceiptModel } from './useReceipt.ts';
