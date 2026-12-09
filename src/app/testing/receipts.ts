// Tickets en curso como los manda el servidor, para las pruebas de la aplicación.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import type { Notice, PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';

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
  reason: null,
  ...change,
});

// /api/home con esos tickets en curso y esos avisos sin ver.
export const homeWith = (receipts: PendingReceipt[], notices: Notice[] = []): HomeResponse => ({
  today: '2026-12-08',
  monthlySpending: null,
  hasPurchases: notices.length > 0,
  receiptsAddress: null,
  pending: { receipts, notices },
});

// El aviso de un ticket que se guardó solo, como lo manda el servidor.
export const savedNotice = (change: Partial<Notice> = {}): Notice => ({
  id: 'n1',
  kind: 'saved',
  purchaseId: 'p1',
  summary: {
    storeName: 'Diarco Barrio',
    date: '2026-12-06',
    totalCents: 7_708_215,
    productCount: 5,
    notBalancedByCents: null,
  },
  ...change,
});
