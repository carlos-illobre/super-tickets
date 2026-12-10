// Tickets en curso como los manda el servidor, para las pruebas de la aplicación.
import type { HomeResponse } from '@super-tickets/shared/contracts/app';
import type {
  Notice,
  PendingReceipt,
  ReviewResponse,
  SavedNotice,
} from '@super-tickets/shared/contracts/receipt-upload';
import { diarcoRead } from '@super-tickets/shared/testing';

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
  canComplete: false,
  duplicate: null,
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
export const savedNotice = (change: Partial<SavedNotice> = {}): SavedNotice => ({
  id: 'n1',
  kind: 'saved',
  purchaseId: 'p1',
  summary: {
    storeName: 'Diarco Barrio',
    chain: { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: 3 },
    date: '2026-12-06',
    totalCents: 7_708_215,
    productCount: 5,
    notBalancedByCents: null,
  },
  ...change,
});

// El ticket de Diarco para revisar: no cierra por $ 1.250 (03, E46), con lo que la prueba cambie.
export const reviewTicket = (
  change: Partial<ReviewResponse['draft']> = {},
  ticket: Partial<Omit<ReviewResponse, 'draft'>> = {},
): ReviewResponse => ({
  id: 'r1',
  source: 'camera',
  partCount: 1,
  version: 3,
  toleranceCents: 0,
  draft: { ...diarcoRead, totalCents: 7_583_215, ...change },
  ...ticket,
});
