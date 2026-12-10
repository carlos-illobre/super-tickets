// Las llamadas de las compras al servidor (diseño de purchases, «API»), validadas con su contrato: la
// lista del mes, el detalle, corregirlo y sus copias chicas, que llegan como imagen.

import { noContent } from '@super-tickets/shared/contracts';
import {
  type ChangeBody,
  changeResult,
  purchaseDetail,
  purchasesMonth,
} from '@super-tickets/shared/contracts/purchases';
import { api } from '../../platform/api.ts';

const base = '/api/purchases';

export const purchasesApi = {
  // Sin mes, el en curso.
  month: (month: string | null) =>
    api.call(month === null ? base : `${base}?month=${month}`, purchasesMonth),
  detail: (id: string) => api.call(`${base}/${id}`, purchaseDetail),
  correct: (id: string, body: ChangeBody) =>
    api.call(`${base}/${id}`, changeResult, { method: 'PATCH', body }),
  remove: (id: string, version: number) =>
    api.call(`${base}/${id}`, noContent, { method: 'DELETE', body: { version } }),
  copy: (id: string, position: number) => api.file(`${base}/${id}/copies/${position}`),
};
