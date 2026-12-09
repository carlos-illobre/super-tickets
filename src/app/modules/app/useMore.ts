// El modelo de Más (diseño de app, «2 · Más»): Configuración y «Salir» (01 · R3.4); Comercios y
// Exportar llegan con sus pantallas.
import { paths, router } from '../../platform/router.ts';
import { signOut } from '../sign-in/index.ts';

export type MoreModel = { openSettings(): void; signOut(): void };

export const useMore = (): MoreModel => ({
  openSettings: () => router.navigate(paths.settings),
  signOut: () => void signOut(),
});
