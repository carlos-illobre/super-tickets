// Los tickets en curso que tiene el servidor (03 · pantalla 2): llegan con Inicio, se piden de nuevo
// al terminar de mandar uno y, mientras alguno se manda o se lee, cada cambio llega por el canal en
// tiempo real (ADR-017).
import { createStore } from '@carlos-illobre/app-kit/store';
import {
  type PendingReceipt,
  type ReceiptChanged,
  receiptChanged,
} from '@super-tickets/shared/contracts/receipt-upload';
import { uploadApi } from './api.ts';
import { showNotices } from './notices.ts';

export const pending = createStore<readonly PendingReceipt[]>([]);

export async function refreshPending(): Promise<void> {
  const result = await uploadApi.pending();
  if (!result.ok) return;
  pending.set(result.data.receipts);
  showNotices(result.data.notices);
}

// Lo que llega por el canal: el ticket como quedó (arriba si es nuevo), el que ya no está o el aviso
// de uno que se guardó.
export function applyChange(data: unknown): void {
  const parsed = receiptChanged.safeParse(data);
  if (!parsed.success) return;
  const change: ReceiptChanged = parsed.data;
  if ('notice' in change) {
    showNotices([change.notice]);
    return;
  }
  if ('removed' in change) {
    pending.set(pending.get().filter((receipt) => receipt.id !== change.removed));
    return;
  }
  const others = pending.get().filter((receipt) => receipt.id !== change.receipt.id);
  const known = others.length < pending.get().length;
  pending.set(
    known
      ? pending
          .get()
          .map((receipt) => (receipt.id === change.receipt.id ? change.receipt : receipt))
      : [change.receipt, ...others],
  );
}

// Si hay algo que esperar por el canal: un ticket mandándose o leyéndose.
export const awaiting = (receipts: readonly PendingReceipt[], sending: number) =>
  sending > 0 ||
  receipts.some((receipt) => receipt.state === 'sending' || receipt.state === 'reading');
