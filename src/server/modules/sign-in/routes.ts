// Las rutas de entrar (diseño de sign-in, «API»): sin sesión, con tope de intentos por dirección y
// por dispositivo. Ofrecer la huella del dispositivo, el `nonce` de Google, entrar con cada uno y
// salir.

import { fail, readBody } from '@carlos-illobre/server-kit';
import {
  authenticationOptions,
  readResponse,
  verifyAuthentication,
  verifyGoogleCredential,
} from '@carlos-illobre/sign-in/server';
import { googleBody, passkeyBody, startBody } from '@super-tickets/shared/contracts/sign-in';
import type { Context } from 'hono';
import type { Platform } from '../../platform/modules.ts';
import type { SignInContext } from './context.ts';
import { ownerSubject, saveOwnerSubject } from './data.ts';
import { devicePasskeys, findPasskey, markUsed } from './devices-data.ts';
import { checkOwner } from './rules.ts';
import { signInSettings } from './settings.ts';

const start = readBody(startBody);
const google = readBody(googleBody);
const passkey = readBody(passkeyBody);

// El celular con la huella que firmó el desafío, si todo cierra; anota su uso.
async function checkPasskey(ctx: SignInContext, response: unknown, now: Date) {
  const read = readResponse(response);
  const use = read && (await ctx.nonces.take(read.challenge));
  if (!(read && use?.purpose === 'webauthn-sign-in')) return false;
  const found = await findPasskey(ctx.db, read.credentialId);
  if (!found) return false;
  const counter = await verifyAuthentication(ctx.rp, response, read.challenge, found.passkey);
  if (counter === undefined) return false;
  await markUsed(ctx.db, found.id, counter, now);
  return true;
}

// Los intentos se cuentan por dirección y, si se sabe, por dispositivo.
const tooMany = (ctx: SignInContext, c: Context, deviceId?: string) =>
  ctx.attempts(c, [c.get('ipAddress'), ...(deviceId === undefined ? [] : [`device:${deviceId}`])]);

// Lo que se ofrece antes de entrar: la huella del dispositivo y el `nonce` de Google.
function addOffers({ http, config }: Platform, ctx: SignInContext) {
  // Si el dispositivo tiene una huella habilitada, las opciones para pedirla enseguida (R2.1).
  http.post('/api/sign-in/start', start.step, async (c) => {
    const { deviceId } = start.of(c);
    const refused = tooMany(ctx, c, deviceId);
    if (refused) return refused;
    const allow = await devicePasskeys(ctx.db, deviceId);
    if (allow.length === 0) return c.json({ passkey: null });
    const challenge = await ctx.nonces.issue(signInSettings.challengeMs, {
      purpose: 'webauthn-sign-in',
      deviceId,
      deviceName: null,
    });
    if (challenge === undefined) return fail(c, 429, 'too-many-requests');
    return c.json({
      passkey: { options: await authenticationOptions(ctx.rp, { challenge, allow }) },
    });
  });

  http.post('/api/sign-in/google-nonce', async (c) => {
    const refused = tooMany(ctx, c);
    if (refused) return refused;
    const nonce = await ctx.nonces.issue(signInSettings.googleNonceMs, {
      purpose: 'google',
      deviceId: null,
      deviceName: null,
    });
    if (nonce === undefined) return fail(c, 429, 'too-many-requests');
    return c.json({ nonce, clientId: config.GOOGLE_CLIENT_ID });
  });
}

function addSignIns({ http, clock, config }: Platform, ctx: SignInContext) {
  // Solo la cuenta de Carlos (R1.1, R1.2); después, si el dispositivo no tiene huella, se ofrece.
  http.post('/api/sign-in/google', google.step, async (c) => {
    const { credential, deviceId } = google.of(c);
    const refused = tooMany(ctx, c, deviceId);
    if (refused) return refused;
    const identity = await verifyGoogleCredential(credential, ctx.google);
    const use = identity && (await ctx.nonces.take(identity.nonce));
    if (!identity || use?.purpose !== 'google')
      return ctx.reject(c, 401, 'google-failed', 'google');
    const check = checkOwner(identity, config.OWNER_GOOGLE_EMAIL, await ownerSubject(ctx.db));
    if (check === 'not-allowed') return ctx.reject(c, 403, 'not-allowed', 'google');
    if (check === 'first-time') await saveOwnerSubject(ctx.db, identity.subject, clock.now());
    await ctx.signIn(c, deviceId, 'google');
    return c.json({ offerPasskey: (await devicePasskeys(ctx.db, deviceId)).length === 0 });
  });

  http.post('/api/sign-in/passkey', passkey.step, async (c) => {
    const { deviceId, response } = passkey.of(c);
    const refused = tooMany(ctx, c, deviceId);
    if (refused) return refused;
    if (!(await checkPasskey(ctx, response, clock.now())))
      return ctx.reject(c, 401, 'passkey-failed', 'passkey');
    await ctx.signIn(c, deviceId, 'passkey');
    return c.json({ ok: true });
  });

  // Salir (R3.4): no exige sesión, así una vencida también deja la pantalla de entrar.
  http.post('/api/sign-in/sign-out', async (c) => {
    await ctx.signOut(c);
    return c.json({ ok: true });
  });
}

export function addEntryRoutes(platform: Platform, ctx: SignInContext) {
  addOffers(platform, ctx);
  addSignIns(platform, ctx);
}
