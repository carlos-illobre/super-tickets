// Las llamadas de cargar un ticket al servidor (diseño de receipt-upload, «API»), validadas con sus
// contratos.
import {
  noContent,
  pendingResponse,
  reserveResponse,
} from '@supermercado/shared/contracts/receipt-upload';
import { api } from '../../platform/api.ts';

const base = '/api/receipt-upload';

export const uploadApi = {
  pending: () => api.call(`${base}/pending`, pendingResponse),
  reserve: (partCount: number, qrText: string | null) =>
    api.call(`${base}/receipts`, reserveResponse, {
      method: 'POST',
      body: { partCount, qrText },
    }),
  sendPart: (id: string, position: number, bytes: Uint8Array) =>
    api.call(`${base}/receipts/${id}/parts/${position}`, noContent, { method: 'PUT', bytes }),
  retake: (id: string, partCount: number, qrText: string | null) =>
    api.call(`${base}/receipts/${id}/parts`, noContent, {
      method: 'PUT',
      body: { partCount, qrText },
    }),
  retry: (id: string) => api.call(`${base}/receipts/${id}/retry`, noContent, { method: 'POST' }),
  discard: (id: string) => api.call(`${base}/receipts/${id}`, noContent, { method: 'DELETE' }),
  seen: (ids: string[]) =>
    api.call(`${base}/notices/seen`, noContent, { method: 'POST', body: { ids } }),
};
