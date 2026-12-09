// La fachada del módulo sign-in para los otros módulos: salir (Más).
import { paths, router } from '../../platform/router.ts';
import { leave } from '../../shell/session.ts';
import { signInApi } from './api.ts';
import { forgetGoogleChoice } from './google.ts';
import { offer } from './passkey.ts';

// «Salir» (R3.4): cierra la sesión, deja la pantalla de entrar con Inicio detrás y sin el paso de
// adentro en el historial, y Google vuelve a pedir la cuenta. Sin conexión, la sesión del servidor
// vence sola (12 horas) y en este dispositivo se sale igual.
export async function signOut(): Promise<void> {
  await signInApi.signOut();
  forgetGoogleChoice();
  offer.set(false);
  leave();
  router.navigate(paths.home, { replace: true });
}
