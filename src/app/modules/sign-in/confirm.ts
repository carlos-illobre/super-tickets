// Confirmar que es Carlos para guardar un servicio (R3.5; 08 · R7.5; ADR-018): si este dispositivo
// tiene la huella, la pide como al entrar y devuelve la prueba; si no, avisa que hace falta Google,
// que Configuración pide con el mismo botón de Entrar (`createGoogleEntry`).
import { signWithPasskey } from '@carlos-illobre/sign-in/browser';
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import { deviceId } from '../../platform/device.ts';
import { signInApi } from './api.ts';

export type Confirmation =
  | { proof: ConfirmationProof }
  | { problem: 'cancelled' | 'no-passkey' | 'offline' };

export async function confirmWithPasskey(): Promise<Confirmation> {
  const options = await signInApi.confirmOptions(deviceId());
  if (!options.ok) return { problem: options.error === 'offline' ? 'offline' : 'cancelled' };
  if (options.data.passkey === null) return { problem: 'no-passkey' };
  const response = await signWithPasskey(options.data.passkey.options);
  return response === undefined ? { problem: 'cancelled' } : { proof: { passkey: response } };
}
