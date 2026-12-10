// Comercios en las pruebas de la aplicación: lo que contesta el servidor (05 · pantallas 1 y 2; E01,
// E02, E07, E18, E21).
import type { StoreDetail, StoreRow } from '@super-tickets/shared/contracts/stores';
import { openSignedIn } from './open.ts';
import { fakeServer, type Routes } from './server.ts';

const diarcoMark = { name: 'Diarco Barrio', logo: null, initial: 'D', color: 3 };

export const diarcoRow = (change: Partial<StoreRow> = {}): StoreRow => ({
  id: 'diarco',
  name: 'Diarco Barrio',
  mark: diarcoMark,
  purchaseCount: 4,
  lastPurchaseDate: '2026-12-06',
  ...change,
});

export const cotoRow = (change: Partial<StoreRow> = {}): StoreRow => ({
  id: 'coto',
  name: 'Coto',
  mark: { name: 'Coto', logo: null, initial: 'C', color: 1 },
  purchaseCount: 1,
  lastPurchaseDate: '2026-11-20',
  ...change,
});

// Diarco Barrio con dos sucursales y una compra sin sucursal (E07).
export const diarcoDetail = (change: Partial<StoreDetail> = {}): StoreDetail => ({
  today: '2026-12-08',
  store: {
    id: 'diarco',
    name: 'Diarco Barrio',
    taxId: '30607371799',
    mark: diarcoMark,
    chains: ['Diarco Barrio'],
    version: 1,
  },
  branches: [
    {
      id: 'quilmes',
      name: 'Quilmes',
      purchaseCount: 3,
      lastPurchaseDate: '2026-12-06',
      version: 1,
    },
    {
      id: 'bernal',
      name: 'Sucursal 0012',
      purchaseCount: 1,
      lastPurchaseDate: '2026-10-15',
      version: 1,
    },
  ],
  withoutBranchCount: 1,
  ...change,
});

// Abre la aplicación y va a Más → Comercios, con lo que el servidor contesta.
export async function openStores(routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/stores': [200, { today: '2026-12-08', stores: [cotoRow(), diarcoRow()] }],
    'GET /api/stores/diarco': [200, diarcoDetail()],
    ...routes,
  });
  await openSignedIn();
  const { frameKit } = await import('../views/standard/app/frame-kit.ts');
  await frameKit.go('Más');
  await frameKit.openStores();
  return server;
}
