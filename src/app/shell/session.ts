// Si Carlos entró (01 · R3): al abrir la aplicación, nunca (R3.1), aunque el navegador tenga una
// sesión de antes; entra con Google o con la huella, y deja de estar adentro al salir, cuando el
// servidor dice que la sesión se cerró o con el candado de los 5 minutos (R3.2).
import { createStore } from '@carlos-illobre/app-kit/store';
import { api } from '../platform/api.ts';

export const signedIn = createStore(false);

export function enter(): void {
  api.sessionClosed.set(false);
  signedIn.set(true);
}

export const leave = (): void => signedIn.set(false);

api.sessionClosed.subscribe((closed) => {
  if (closed) leave();
});
