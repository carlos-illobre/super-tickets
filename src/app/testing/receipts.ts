// Tickets en curso como los manda el servidor, para las pruebas de la aplicación.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import type { PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';

export const receipt = (change: Partial<PendingReceipt> = {}): PendingReceipt => ({
  id: 'r1',
  source: 'camera',
  state: 'reading',
  createdAt: new Date().toISOString(),
  partCount: 1,
  stepsDone: [],
  failure: null,
  store: null,
  totalCents: null,
  ...change,
});

// /api/home con esos tickets en curso.
export const homeWith = (receipts: PendingReceipt[]): HomeResponse => ({
  today: '2026-12-08',
  monthlySpending: null,
  hasPurchases: false,
  receiptsAddress: null,
  pending: { receipts, notices: 0 },
});
