// Las llamadas de los productos al servidor (diseño de products, «API»), validadas con su contrato.
import { productDetail, productList } from '@supermercado/shared/contracts/products';
import { api } from '../../platform/api.ts';

const base = '/api/products';

export const productsApi = {
  // Sin nada escrito, los comprados más recientemente (06 · R4.2).
  list: (query: string) =>
    api.call(query === '' ? base : `${base}?q=${encodeURIComponent(query)}`, productList),
  // El detalle con la evolución del precio (R5).
  detail: (id: string) => api.call(`${base}/${id}`, productDetail),
};
