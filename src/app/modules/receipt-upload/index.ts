// La fachada del módulo receipt-upload para los demás módulos (ADR-005): Inicio le pasa los tickets
// en curso y los avisos que trajo. Lo de la revisión que usa el detalle de una compra está en
// review/index.ts, para que no viaje con el arranque.
import type { Notice, PendingReceipt } from '@super-tickets/shared/contracts/receipt-upload';
import { showNotices } from './notices.ts';
import { pending } from './pending.ts';

export function showPending(receipts: readonly PendingReceipt[], notices: readonly Notice[]) {
  pending.set(receipts);
  showNotices(notices);
}
