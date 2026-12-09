// Productos en las pruebas de la aplicación: lo que contesta el servidor (06 · R4; E12, E13).
import type { ProductRow } from '@supermercado/shared/contracts/products';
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
