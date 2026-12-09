// Las llamadas de las compras al servidor (diseño de purchases, «API»), validadas con su contrato: la
// lista del mes, el detalle y sus copias chicas, que llegan como imagen.
import { purchaseDetail, purchasesMonth } from '@supermercado/shared/contracts/purchases';
import { api } from '../../platform/api.ts';

const base = '/api/purchases';

export const purchasesApi = {
  // Sin mes, el en curso.
  month: (month: string | null) =>
    api.call(month === null ? base : `${base}?month=${month}`, purchasesMonth),
  detail: (id: string) => api.call(`${base}/${id}`, purchaseDetail),
  copy: (id: string, position: number) => api.file(`${base}/${id}/copies/${position}`),
};
