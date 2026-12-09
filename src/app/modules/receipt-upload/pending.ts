// Los tickets en curso que tiene el servidor (03 · pantalla 2): llegan con Inicio y se piden de nuevo
// cuando cambia alguno.
import { createStore } from '@carlos-illobre/app-kit/store';
import type { PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';
import { uploadApi } from './api.ts';

export const pending = createStore<readonly PendingReceipt[]>([]);

export async function refreshPending(): Promise<void> {
  const result = await uploadApi.pending();
  if (result.ok) pending.set(result.data.receipts);
}
