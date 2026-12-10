// Las rutas de los celulares con la huella (01 · R2.3, R4; 08 · R4), con sesión: habilitar la huella
// en este dispositivo, la lista y «Quitar» con su «Deshacer».
import { fail, newId, readBody } from '@carlos-illobre/server-kit';
import {
  readResponse,
  registrationOptions,
  verifyRegistration,
} from '@carlos-illobre/sign-in/server';
import {
  registerOptionsBody,
  type TrustedDevicesResponse,
  trustDeviceBody,
} from '@super-tickets/shared/contracts/sign-in';
import { localDate, localTime } from '@super-tickets/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import type { RequestSession } from '../../platform/session.ts';
import type { SignInContext } from './context.ts';
import {
  addTrustedDevice,
  devicePasskeys,
  listTrustedDevices,
  purgeRemoved,
  removeTrustedDevice,
  restoreTrustedDevice,
  type TrustedDeviceRow,
} from './devices-data.ts';
import { canTrustDevice, undoSince, undoUntil } from './rules.ts';
import { signInSettings } from './settings.ts';

const registerOptions = readBody(registerOptionsBody);
const trust = readBody(trustDeviceBody);
const path = '/api/sign-in/trusted-devices';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

const toTrustedDevice = (row: TrustedDeviceRow, deviceId: string) => ({
  id: row.id,
  deviceName: row.deviceName,
  createdAt: localDate(row.createdAt),
  lastUsedAt: { date: localDate(row.lastUsedAt), time: localTime(row.lastUsedAt) },
  isThisDevice: row.deviceId === deviceId,
});

// Habilitar la huella en este dispositivo: las opciones y la credencial nueva.
function addTrust({ http, clock, sessions, audit }: Platform, ctx: SignInContext) {
  const canTrust = async (c: Context, deviceId: string) =>
    canTrustDevice(sessions.of(c), deviceId, (await devicePasskeys(ctx.db, deviceId)).length > 0);

  http.post(`${path}/register-options`, sessions.required, registerOptions.step, async (c) => {
    const { deviceId, deviceName } = registerOptions.of(c);
    if (!(await canTrust(c, deviceId))) return fail(c, 403, 'google-required');
    const challenge = await ctx.nonces.issue(signInSettings.challengeMs, {
      purpose: 'webauthn-register',
      deviceId,
      deviceName,
    });
    if (challenge === undefined) return fail(c, 429, 'too-many-requests');
    const options = await registrationOptions(ctx.rp, {
      challenge,
      userId: 'owner',
      userName: signInSettings.relyingPartyName,
      exclude: await devicePasskeys(ctx.db),
    });
    return c.json(options);
  });

  http.post(path, sessions.required, trust.step, async (c) => {
    const { deviceId, response } = trust.of(c);
    const read = readResponse(response);
    const use = read && (await ctx.nonces.take(read.challenge));
    const fits = read && use?.purpose === 'webauthn-register' && use.deviceId === deviceId;
    const passkey = fits && (await verifyRegistration(ctx.rp, response, read.challenge));
    if (!(passkey && use?.deviceName)) return fail(c, 401, 'passkey-failed');
    const device = {
      id: newId(clock),
      deviceId,
      deviceName: use.deviceName,
      createdAt: clock.now(),
    };
    await addTrustedDevice(ctx.db, device, passkey);
    audit.record({ type: 'trusted-device-added', data: { id: device.id, deviceId } });
    return c.json({ ok: true });
  });
}

// La lista (R4.1) y si este dispositivo puede habilitar la huella (08 · R4.1), para la sesión que
// pregunta. También la pide Configuración, por la fachada.
export async function trustedDevicesFor(
  { clock }: Platform,
  ctx: SignInContext,
  session: RequestSession,
): Promise<TrustedDevicesResponse> {
  const now = clock.now();
  const { deviceId } = session;
  await purgeRemoved(ctx.db, undoSince(now, signInSettings.undoMs));
  const rows = await listTrustedDevices(ctx.db);
  return {
    today: localDate(now),
    canTrustThisDevice: canTrustDevice(
      session,
      deviceId,
      rows.some((row) => row.deviceId === deviceId),
    ),
    trustedDevices: rows.map((row) => toTrustedDevice(row, deviceId)),
  };
}

function addList(platform: Platform, ctx: SignInContext) {
  const { http, clock, sessions, audit } = platform;
  http.get(path, sessions.required, async (c) =>
    c.json(await trustedDevicesFor(platform, ctx, sessions.of(c))),
  );

  // «Quitar» (R4.2): queda un minuto para «Deshacer» y después se borra.
  http.delete(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const now = clock.now();
    if (!(id && (await removeTrustedDevice(ctx.db, id, now)))) return fail(c, 404, 'not-found');
    audit.record({ type: 'trusted-device-removed', data: { id } });
    return c.json({ undoUntil: undoUntil(now, signInSettings.undoMs).toISOString() });
  });

  http.post(`${path}/:id/restore`, sessions.required, async (c) => {
    const id = idOf(c);
    const since = undoSince(clock.now(), signInSettings.undoMs);
    if (!(id && (await restoreTrustedDevice(ctx.db, id, since)))) return fail(c, 404, 'not-found');
    audit.record({ type: 'trusted-device-restored', data: { id } });
    return c.json({ ok: true });
  });
}

export function addDeviceRoutes(platform: Platform, ctx: SignInContext) {
  addTrust(platform, ctx);
  addList(platform, ctx);
}
