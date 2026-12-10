// Las llamadas de entrar al servidor (diseño de sign-in, «API»), validadas con sus contratos.
import {
  confirmOptionsResponse,
  googleNonceResponse,
  googleResponse,
  registerOptionsResponse,
  removeTrustedDeviceResponse,
  signedInResponse,
  startResponse,
} from '@super-tickets/shared/contracts/sign-in';
import { api } from '../../platform/api.ts';

const base = '/api/sign-in';
const post = (body: unknown = {}) => ({ method: 'POST' as const, body });

export const signInApi = {
  start: (deviceId: string) => api.call(`${base}/start`, startResponse, post({ deviceId })),
  googleNonce: () => api.call(`${base}/google-nonce`, googleNonceResponse, post()),
  google: (credential: string, deviceId: string) =>
    api.call(`${base}/google`, googleResponse, post({ credential, deviceId })),
  passkey: (deviceId: string, response: unknown) =>
    api.call(`${base}/passkey`, signedInResponse, post({ deviceId, response })),
  signOut: () => api.call(`${base}/sign-out`, signedInResponse, post()),
  registerOptions: (deviceId: string, deviceName: string) =>
    api.call(
      `${base}/trusted-devices/register-options`,
      registerOptionsResponse,
      post({ deviceId, deviceName }),
    ),
  trust: (deviceId: string, response: unknown) =>
    api.call(`${base}/trusted-devices`, signedInResponse, post({ deviceId, response })),
  remove: (id: string) =>
    api.call(`${base}/trusted-devices/${id}`, removeTrustedDeviceResponse, { method: 'DELETE' }),
  // Las opciones para confirmar con la huella un cambio (R3.5).
  confirmOptions: (deviceId: string) =>
    api.call(`${base}/confirm-options`, confirmOptionsResponse, post({ deviceId })),
  restore: (id: string) =>
    api.call(`${base}/trusted-devices/${id}/restore`, signedInResponse, post()),
};
