// La compra de Diarco Barrio como la manda el servidor, para las pruebas de la aplicación.
import type { PurchaseDetail, PurchaseItem } from '@supermercado/shared/contracts/purchases';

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
  store: { name: 'Diarco Barrio', initial: 'D', color: 3 },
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
