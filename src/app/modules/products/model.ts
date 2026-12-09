// La fachada del módulo products para la vista (ADR-005): la lista y el buscador, el detalle con la
// evolución del precio, unir con otro, y sus textos.
export { chartSize, type PriceChart, type ProductView } from './product.ts';
export type { MergeView, ProductRowView } from './rules.ts';
export { texts } from './texts.ts';
export { type MergeModel, useMerge } from './useMerge.ts';
export { type ProductModel, useProduct } from './useProduct.ts';
export { type ProductsModel, useProducts } from './useProducts.ts';
