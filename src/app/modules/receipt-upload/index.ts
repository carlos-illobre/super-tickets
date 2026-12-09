// La fachada del módulo receipt-upload para los demás módulos (ADR-005): Inicio le pasa los tickets
// en curso que trajo.
import type { PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';
import { pending } from './pending.ts';

export const showPending = (receipts: readonly PendingReceipt[]) => pending.set(receipts);
