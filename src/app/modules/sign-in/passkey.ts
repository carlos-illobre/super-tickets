// La huella de este celular: habilitarla (después de entrar con Google, R2.3, o desde Configuración,
// 08 · R4.1), si se ofrece después de Google y «Ahora no», que se anota en el dispositivo y no
// vuelve a ofrecerse.
import { createStore } from '@carlos-illobre/app-kit/store';
import { canUsePasskey, createPasskey } from '@carlos-illobre/sign-in/browser';
import { deviceId, deviceName, isPhone } from '../../platform/device.ts';
import { signInApi } from './api.ts';

const declinedKey = 'super-tickets.passkey-declined';

// Si hay que mostrar «¿Usar la huella en este celular?».
export const offer = createStore(false);

export const declineOffer = (): void => {
  localStorage.setItem(declinedKey, 'yes');
  offer.set(false);
};

// Se ofrece una vez, en un celular que puede usar la huella y no la tiene (R2.3).
export const shouldOffer = async (serverOffers: boolean): Promise<boolean> =>
  serverOffers && isPhone() && localStorage.getItem(declinedKey) === null && canUsePasskey();

// Habilita la huella en este celular; dice si quedó.
export async function trustThisDevice(): Promise<boolean> {
  const id = deviceId();
  const options = await signInApi.registerOptions(id, await deviceName());
  const response = options.ok ? await createPasskey(options.data) : undefined;
  return response !== undefined && (await signInApi.trust(id, response)).ok;
}
