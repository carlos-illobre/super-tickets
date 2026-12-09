// Las llamadas de las compras al servidor (diseño de purchases, «API»), validadas con su contrato: el
// detalle y sus copias chicas, que llegan como imagen.
import { purchaseDetail } from '@supermercado/shared/contracts/purchases';
import { api } from '../../platform/api.ts';

const base = '/api/purchases';

export const purchasesApi = {
  detail: (id: string) => api.call(`${base}/${id}`, purchaseDetail),
  copy: (id: string, position: number) => api.file(`${base}/${id}/copies/${position}`),
};
