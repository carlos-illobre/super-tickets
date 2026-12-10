// El modelo de Más (diseño de app, «2 · Más»): Comercios, Exportar, Configuración y «Salir»
// (01 · R3.4).
import { paths, router } from '../../platform/router.ts';
import { signOut } from '../sign-in/index.ts';

export type MoreModel = {
  openStores(): void;
  openExport(): void;
  openSettings(): void;
  signOut(): void;
};

export const useMore = (): MoreModel => ({
  openStores: () => router.navigate(paths.stores),
  openExport: () => router.navigate(paths.export),
  openSettings: () => router.navigate(paths.settings),
  signOut: () => void signOut(),
});
