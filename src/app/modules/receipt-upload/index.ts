// La fachada del módulo receipt-upload para los demás módulos (ADR-005): Inicio le pasa los tickets
// en curso y los avisos que trajo.
import type { Notice, PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';
import { showNotices } from './notices.ts';
import { pending } from './pending.ts';

export function showPending(receipts: readonly PendingReceipt[], notices: readonly Notice[]) {
  pending.set(receipts);
  showNotices(notices);
}
