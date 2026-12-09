// La fachada del módulo sign-in para los otros módulos: salir (Más), la lista de celulares con la
// huella y habilitarla en este (Configuración).
import { canUsePasskey } from '@carlos-illobre/sign-in/browser';
import { isPhone } from '../../platform/device.ts';
import { lastSeen } from '../../platform/last-seen.ts';
import { paths, router } from '../../platform/router.ts';
import { leave } from '../../shell/session.ts';
import { signInApi } from './api.ts';
import { forgetGoogleChoice } from './google.ts';
import { offer } from './passkey.ts';

export type { TrustedDevice } from '@supermercado/shared/contracts/sign-in';
export { trustThisDevice } from './passkey.ts';
export { texts as signInTexts } from './texts.ts';

// Si este dispositivo es un celular que puede usar la huella (R2.2).
export const canTrustHere = async (): Promise<boolean> => isPhone() && (await canUsePasskey());

export const trustedDevicesApi = {
  list: signInApi.trustedDevices,
  remove: signInApi.remove,
  restore: signInApi.restore,
};

// «Salir» (R3.4): cierra la sesión, deja la pantalla de entrar con Inicio detrás y sin el paso de
// adentro en el historial, y Google vuelve a pedir la cuenta. Sin conexión, la sesión del servidor
// vence sola (12 horas) y en este dispositivo se sale igual. Lo último visto se olvida.
export async function signOut(): Promise<void> {
  await signInApi.signOut();
  forgetGoogleChoice();
  lastSeen.clear();
  offer.set(false);
  leave();
  router.navigate(paths.home, { replace: true });
}
