// La dirección de la aplicación (app-kit) y la de cada pantalla que ya existe.
import { createRouter } from '@carlos-illobre/app-kit/router';

export const paths = {
  home: '/',
  more: '/more',
  settings: '/settings',
  readingCosts: '/settings/reading-costs',
  camera: '/camera',
  purchase: (id: string) => `/purchases/${id}`,
  review: (id: string) => `/review/${id}`,
  duplicate: (id: string) => `/duplicate/${id}`,
} as const;

// El id de la compra de `/purchases/:id`.
export const purchaseIdOf = (path: string) => path.slice(paths.purchase('').length);
// El id del ticket de `/review/:id`.
export const reviewIdOf = (path: string) => path.slice(paths.review('').length);

// El id del ticket de `/duplicate/:id`.
export const duplicateIdOf = (path: string) => path.slice(paths.duplicate('').length);

export const router = createRouter();
