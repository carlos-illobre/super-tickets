// La dirección de la aplicación (app-kit) y la de cada pantalla que ya existe.
import { createRouter } from '@carlos-illobre/app-kit/router';

export const paths = {
  home: '/',
  more: '/more',
  settings: '/settings',
  readingCosts: '/settings/reading-costs',
  // Exportar (09 · pantalla 1), desde Más.
  export: '/export',
  camera: '/camera',
  purchases: '/purchases',
  // Las compras de otro mes que el en curso (04 · R2.3).
  purchasesOf: (month: string) => `/purchases/month/${month}`,
  purchase: (id: string) => `/purchases/${id}`,
  spending: '/spending',
  // De dónde sale la inflación de un mes, y la acumulada abierta en sus meses (07 · pantalla 2).
  inflation: (month: string) => `/spending/inflation/${month}`,
  accumulated: '/spending/inflation',
  // Productos (06 · pantalla 1).
  products: '/products',
  // Un producto (06 · pantalla 2).
  product: (id: string) => `/products/${id}`,
  // Unir un producto con otro (06 · pantalla 2, «Unir con otro»).
  merge: (id: string) => `/products/${id}/merge`,
  // Comercios y un comercio (05 · pantallas 1 y 2), desde Más.
  stores: '/stores',
  store: (id: string) => `/stores/${id}`,
  review: (id: string) => `/review/${id}`,
  duplicate: (id: string) => `/duplicate/${id}`,
} as const;

// El mes de `/purchases/month/:month`; en `/purchases`, ninguno: el en curso.
export const monthOfPath = (path: string) =>
  path.startsWith(paths.purchasesOf('')) ? path.slice(paths.purchasesOf('').length) : null;

// El mes de `/spending/inflation/:month`.
export const inflationMonthOf = (path: string) => path.slice(paths.inflation('').length);

// El id de la compra de `/purchases/:id`.
export const purchaseIdOf = (path: string) => path.slice(paths.purchase('').length);
// El id del producto de `/products/:id`.
export const productIdOf = (path: string) =>
  path.slice(paths.product('').length).split('/')[0] as string;
// El id del comercio de `/stores/:id`.
export const storeIdOf = (path: string) => path.slice(paths.store('').length);
// El id del ticket de `/review/:id`.
export const reviewIdOf = (path: string) => path.slice(paths.review('').length);

// El id del ticket de `/duplicate/:id`.
export const duplicateIdOf = (path: string) => path.slice(paths.duplicate('').length);

export const router = createRouter();
