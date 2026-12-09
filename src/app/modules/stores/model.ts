// La fachada del módulo stores para la vista (ADR-005): Comercios y un comercio, y sus textos.
export type { BranchRowView, StoreRowView, StoreView } from './rules.ts';
export { texts } from './texts.ts';
export type { BranchSheet } from './useBranchSheet.ts';
export { type StoreModel, useStoreDetail } from './useStoreDetail.ts';
export { type StoresModel, useStores } from './useStores.ts';
