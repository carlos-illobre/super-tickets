// La dirección de la aplicación (app-kit) y la de cada pantalla que ya existe.
import { createRouter } from '@carlos-illobre/app-kit/router';

export const paths = {
  home: '/',
  more: '/more',
  settings: '/settings',
  readingCosts: '/settings/reading-costs',
  camera: '/camera',
  purchase: (id: string) => `/purchases/${id}`,
} as const;

// El id de la compra de `/purchases/:id`.
export const purchaseIdOf = (path: string) => path.slice(paths.purchase('').length);

export const router = createRouter();
