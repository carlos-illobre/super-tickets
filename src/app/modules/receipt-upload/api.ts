// Las llamadas de cargar un ticket al servidor (diseño de receipt-upload, «API»), validadas con sus
// contratos.
import {
  draftResponse,
  duplicateResponse,
  noContent,
  pendingResponse,
  type ReviewDraft,
  reserveResponse,
  reviewResponse,
  saveResponse,
} from '@super-tickets/shared/contracts/receipt-upload';
import { storeChoicesResponse } from '@super-tickets/shared/contracts/stores';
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
  manual: (id: string) => api.call(`${base}/receipts/${id}/manual`, noContent, { method: 'POST' }),
  retry: (id: string) => api.call(`${base}/receipts/${id}/retry`, noContent, { method: 'POST' }),
  discard: (id: string) => api.call(`${base}/receipts/${id}`, noContent, { method: 'DELETE' }),
  // La revisión (pantalla 3).
  review: (id: string) => api.call(`${base}/receipts/${id}`, reviewResponse),
  photo: (id: string, position: number) => api.file(`${base}/receipts/${id}/parts/${position}`),
  saveDraft: (id: string, draft: ReviewDraft, version: number) =>
    api.call(`${base}/receipts/${id}/draft`, draftResponse, {
      method: 'PUT',
      body: { draft, version },
    }),
  save: (id: string, version: number) =>
    api.call(`${base}/receipts/${id}/save`, saveResponse, { method: 'POST', body: { version } }),
  // Los comercios para elegir el de un ticket sin CUIT (05 · R1.4).
  storeChoices: () => api.call('/api/stores/choices', storeChoicesResponse),
  // Un repetido (pantalla 4).
  duplicate: (id: string) => api.call(`${base}/receipts/${id}/duplicate`, duplicateResponse),
  replace: (id: string) =>
    api.call(`${base}/receipts/${id}/replace`, noContent, { method: 'POST' }),
  seen: (ids: string[]) =>
    api.call(`${base}/notices/seen`, noContent, { method: 'POST', body: { ids } }),
};
