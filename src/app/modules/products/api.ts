// Las llamadas de los productos al servidor (diseño de products, «API»), validadas con su contrato.
import {
  type MergeBody,
  mergeCandidates,
  mergeResult,
  productDetail,
  productList,
  type RenameBody,
  renameResult,
} from '@super-tickets/shared/contracts/products';
import { api } from '../../platform/api.ts';

const base = '/api/products';

export const productsApi = {
  // Sin nada escrito, los comprados más recientemente (06 · R4.2).
  list: (query: string) =>
    api.call(query === '' ? base : `${base}?q=${encodeURIComponent(query)}`, productList),
  // El detalle con la evolución del precio (R5).
  detail: (id: string) => api.call(`${base}/${id}`, productDetail),
  // El nombre nuevo con la versión que se vio (R2.1).
  rename: (id: string, body: RenameBody) =>
    api.call(`${base}/${id}`, renameResult, { method: 'PATCH', body }),
  // Con los que se puede unir: del mismo comercio, sin código de barras (R3.1).
  candidates: (id: string) => api.call(`${base}/${id}/merge-candidates`, mergeCandidates),
  merge: (body: MergeBody) => api.call(`${base}/merge`, mergeResult, { method: 'POST', body }),
};
