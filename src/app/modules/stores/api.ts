// Las llamadas de Comercios al servidor (diseño de stores, «API»), validadas con su contrato.
import { storeDetail, storeList } from '@supermercado/shared/contracts/stores';
import { api } from '../../platform/api.ts';

const base = '/api/stores';

export const storesApi = {
  list: () => api.call(base, storeList),
  detail: (id: string) => api.call(`${base}/${id}`, storeDetail),
};
