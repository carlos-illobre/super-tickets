// El modelo de Más (diseño de app, «2 · Más»): Comercios, Configuración y «Salir» (01 · R3.4);
// Exportar llega con su pantalla.
import { paths, router } from '../../platform/router.ts';
import { signOut } from '../sign-in/index.ts';

export type MoreModel = { openStores(): void; openSettings(): void; signOut(): void };

export const useMore = (): MoreModel => ({
  openStores: () => router.navigate(paths.stores),
  openSettings: () => router.navigate(paths.settings),
  signOut: () => void signOut(),
});
