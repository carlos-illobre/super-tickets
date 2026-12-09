// El modelo de Más (diseño de app, «2 · Más»): por ahora solo «Salir» (01 · R3.4); los destinos
// llegan con sus pantallas.
import { signOut } from '../sign-in/index.ts';

export type MoreModel = { signOut(): void };

export const useMore = (): MoreModel => ({ signOut: () => void signOut() });
