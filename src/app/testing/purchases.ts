// La compra de Diarco Barrio como la manda el servidor, y abrirla para corregirla, para las pruebas
// de la aplicación.
import type {
  PurchaseDetail,
  PurchaseItem,
  PurchaseRow,
  PurchasesMonth,
} from '@super-tickets/shared/contracts/purchases';
import { waitFor } from '@testing-library/preact';
import { expect } from 'vitest';
import { frameKit } from '../views/standard/app/frame-kit.ts';
import { purchaseKit } from '../views/standard/purchases/purchase-kit.ts';
import { openSignedIn } from './open.ts';
import { homeWith, savedNotice } from './receipts.ts';
import { type FakeServer, fakeServer, type Route, type Routes } from './server.ts';

const item = (change: Partial<PurchaseItem>): PurchaseItem => ({
  productId: 'pr1',
  productName: 'Cacao en polvo Nesquik 800 g',
  description: 'Cacao Nesquik 800 Gr',
  code: '8445291121904',
  quantityMilli: 1000,
  unit: 'unit',
  unitPriceCents: 1_315_875,
  amountCents: 1_315_875,
  discounts: [{ name: '15% Billeteras Virtuales', amountCents: 197_381 }],
  paidCents: 1_118_494,
  flagged: false,
  ...change,
});

export const diarcoPurchase = (change: Partial<PurchaseDetail> = {}): PurchaseDetail => ({
  id: 'p1',
  storeId: 's1',
  store: { name: 'Diarco Barrio', logo: null, initial: 'D', color: 3 },
  branch: '383 · Av. San Martín 546',
  date: '2026-12-06',
  time: '18:54',
  receiptNumber: '02809-00202637',
  items: [
    item({}),
    item({
      productId: 'pr2',
      productName: 'Bife de chorizo',
      description: 'Bife De Chorizo En Trozo x Kg',
      code: '17637',
      quantityMilli: 2060,
      unit: 'kg',
      unitPriceCents: 2_499_900,
      amountCents: 5_149_794,
      discounts: [],
      paidCents: 5_149_794,
    }),
  ],
  purchaseDiscounts: [],
  linesTotalCents: 6_465_669,
  savingsCents: 197_381,
  totalCents: 6_268_288,
  notBalancedByCents: null,
  copyCount: 2,
  version: 1,
  ...change,
});

export { item as purchaseItem };

// Un mes de la lista como lo manda el servidor: diciembre de 2026, en curso, desde noviembre.
export const purchasesMonthOf = (
  purchases: PurchaseRow[],
  change: Partial<PurchasesMonth> = {},
): PurchasesMonth => ({
  today: '2026-12-08',
  month: '2026-12',
  isCurrent: true,
  firstMonth: '2026-11',
  count: purchases.length,
  totalCents: purchases.reduce((total, purchase) => total + purchase.totalCents, 0),
  purchases,
  ...change,
});

export const purchaseRowOf = (change: Partial<PurchaseRow> = {}): PurchaseRow => ({
  id: 'p1',
  store: { name: 'Diarco Barrio', logo: null, initial: 'D', color: 3 },
  branch: '383 · Av. San Martín 546',
  date: '2026-12-06',
  time: '18:54',
  totalCents: 7_708_215,
  notBalancedByCents: null,
  ...change,
});

const patch = 'PATCH /api/purchases/p1';

// Abre la compra con «Ver» del aviso de guardado; `correct` contesta cada corrección.
export async function openPurchase(detail: PurchaseDetail, correct: Route, routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/home': [200, homeWith([], [savedNotice()])],
    'POST /api/receipt-upload/notices/seen': [204, null],
    'GET /api/purchases/p1': [200, detail],
    [patch]: correct,
    ...routes,
  });
  await openSignedIn();
  await frameKit.act('Ver');
  await waitFor(() => expect(purchaseKit.title()).toBe('Diarco Barrio · 06/12'));
  return server;
}

// Lo que se mandó para corregir, en orden.
export const sent = (server: FakeServer) =>
  server.calls.filter((call) => call.route === patch).map((call) => call.body);
