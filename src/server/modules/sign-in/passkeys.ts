// Lo común de pedir y verificar la huella al entrar y al confirmar un cambio (R2.1, R3.5): las
// opciones con un desafío de un solo uso para las huellas del dispositivo, y la firma verificada con
// una huella habilitada, anotando su uso.
import {
  authenticationOptions,
  readResponse,
  verifyAuthentication,
} from '@carlos-illobre/sign-in/server';
import type { SignInContext } from './context.ts';
import type { NonceUse } from './data.ts';
import { devicePasskeys, findPasskey, markUsed } from './devices-data.ts';
import { signInSettings } from './settings.ts';

// `null` si el dispositivo no tiene huella; `undefined` si ya hay demasiados de un solo uso vivos.
export async function passkeyOffer(
  ctx: SignInContext,
  deviceId: string,
  purpose: 'webauthn-sign-in' | 'webauthn-confirm',
) {
  const allow = await devicePasskeys(ctx.db, deviceId);
  if (allow.length === 0) return null;
  const challenge = await ctx.nonces.issue(signInSettings.challengeMs, {
    purpose,
    deviceId,
    deviceName: null,
  });
  if (challenge === undefined) return undefined;
  return { options: await authenticationOptions(ctx.rp, { challenge, allow }) };
}

// Si la firma cierra con una huella habilitada y el desafío es el que se espera (`accepts`).
export async function verifyPasskey(
  ctx: SignInContext,
  response: unknown,
  now: Date,
  accepts: (use: NonceUse | undefined, passkeyDeviceId: string | undefined) => boolean,
) {
  const read = readResponse(response);
  const use = read && (await ctx.nonces.take(read.challenge));
  const found = read && (await findPasskey(ctx.db, read.credentialId));
  if (!(read && found && accepts(use, found.deviceId))) return false;
  const counter = await verifyAuthentication(ctx.rp, response, read.challenge, found.passkey);
  if (counter === undefined) return false;
  await markUsed(ctx.db, found.id, counter, now);
  return true;
}
