// Las llamadas de Comercios al servidor (diseño de stores, «API»), validadas con su contrato.
import {
  type RenameBody,
  renameBranchResult,
  renameStoreResult,
  storeDetail,
  storeList,
} from '@supermercado/shared/contracts/stores';
import { api } from '../../platform/api.ts';

const base = '/api/stores';

export const storesApi = {
  list: () => api.call(base, storeList),
  detail: (id: string) => api.call(`${base}/${id}`, storeDetail),
  // El nombre nuevo del comercio o de una sucursal, con la versión que se vio (R1.3, R2.4).
  renameStore: (id: string, body: RenameBody) =>
    api.call(`${base}/${id}`, renameStoreResult, { method: 'PATCH', body }),
  renameBranch: (id: string, body: RenameBody) =>
    api.call(`${base}/branches/${id}`, renameBranchResult, { method: 'PATCH', body }),
};
