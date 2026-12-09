// Productos en las pruebas de la aplicación: lo que contesta el servidor (06 · R4, R5; E12, E13, E14,
// E16).
import type { ProductDetail, ProductRow } from '@supermercado/shared/contracts/products';
import { expect } from 'vitest';
import { openSignedIn } from './open.ts';
import { fakeServer, type Routes } from './server.ts';

export const milkRow = (change: Partial<ProductRow> = {}): ProductRow => ({
  id: 'milk',
  name: 'Leche La Serenísima entera ultra 1 L',
  unit: 'unit',
  storeName: 'Diarco Barrio',
  lastUnitPriceCents: 259_787,
  purchaseCount: 3,
  searchText: 'leche la serenisima entera ultra 1 l ls 7790742348302',
  ...change,
});

export const steakRow = (change: Partial<ProductRow> = {}): ProductRow => ({
  id: 'steak',
  name: 'Bife de chorizo en trozo',
  unit: 'kg',
  storeName: 'Diarco Barrio',
  lastUnitPriceCents: 2_549_900,
  purchaseCount: 1,
  searchText: 'bife de chorizo en trozo 17637',
  ...change,
});

// Abre la aplicación y va a Productos, con lo que el servidor contesta sin nada escrito.
export async function openProducts(routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/products': [200, { products: [milkRow(), steakRow()] }],
    ...routes,
  });
  await openSignedIn();
  const { frameKit } = await import('../views/standard/app/frame-kit.ts');
  await frameKit.go('Productos');
  return server;
}

const diarco = { name: 'Diarco Barrio', initial: 'D', color: 3 };

// La leche a $ 2.400,00 en noviembre y a $ 2.597,87 en diciembre (06 · E14), con su descuento.
export const milkDetail = (change: Partial<ProductDetail> = {}): ProductDetail => ({
  today: '2026-12-08',
  product: {
    id: 'milk',
    name: 'Leche La Serenísima entera ultra 1 L',
    unit: 'unit',
    code: '7790742348302',
    codeKind: 'barcode',
    storeName: null,
    version: 1,
  },
  months: [
    { month: '2026-11', priceCents: 240_000, changePercent: null },
    { month: '2026-12', priceCents: 259_787, changePercent: 8.245_416 },
  ],
  lastChange: { against: '2026-11', percent: 8.245_416 },
  yearChangePercent: 8.245_416,
  purchases: [
    {
      purchaseId: 'december',
      date: '2026-12-06',
      time: '18:54',
      store: diarco,
      quantityMilli: 3000,
      unitPriceCents: 259_787,
      discounts: [{ name: '15% Billeteras Virtuales', amountCents: 116_904 }],
    },
    {
      purchaseId: 'november',
      date: '2026-11-02',
      time: null,
      store: diarco,
      quantityMilli: null,
      unitPriceCents: null,
      discounts: [{ name: null, amountCents: 1000 }],
    },
  ],
  ...change,
});

// Abre Productos y toca la leche, con lo que contesta el servidor de su detalle.
export async function openMilk(routes: Routes = {}) {
  const server = await openProducts({ 'GET /api/products/milk': [200, milkDetail()], ...routes });
  const { productsKit } = await import('../views/standard/products/products-kit.ts');
  const { waitFor } = await import('@testing-library/preact');
  await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
  await productsKit.open('Leche La Serenísima entera ultra 1 L');
  return server;
}
