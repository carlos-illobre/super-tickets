// Lo que comparten las rutas de entrar: las sesiones con su memoria, lo de un solo uso, los intentos,
// el sitio para la huella, la verificación de Google, abrir una sesión y rechazar un intento. Al
// armarse le dice a la plataforma cómo saber la sesión de cada pedido.
import { fail, newId } from '@carlos-illobre/server-kit';
import {
  clearSessionCookie,
  createAttempts,
  createOneUse,
  createSessions,
  type GoogleVerifier,
  newToken,
  type RelyingParty,
  readSessionCookie,
  tokenHash,
  writeSessionCookie,
} from '@carlos-illobre/sign-in/server';
import type { Context } from 'hono';
import type { Kysely } from 'kysely';
import type { Platform } from '../../platform/modules.ts';
import { nonceData, openSession, type StoredSession, sessionData } from './data.ts';
import { signInSettings } from './settings.ts';
import type { DB, SignInMethod } from './tables.generated.ts';

// Las sesiones, enchufadas a la plataforma: la de cada pedido sale de su cookie.
function connectSessions(platform: Platform, db: Kysely<DB>) {
  const data = sessionData(db);
  const sessions = createSessions(data, platform.clock, signInSettings.sessions);
  const tokenOf = (c: Context) => readSessionCookie(c);
  const current = async (c: Context) => {
    const token = tokenOf(c);
    return token === undefined ? undefined : sessions.resolve(token);
  };
  platform.sessions.provide({
    of: current,
    knownId: (c) => {
      const token = tokenOf(c);
      return token === undefined ? undefined : sessions.idOf(token);
    },
  });
  return { data, sessions, current };
}

// Entrar, salir y rechazar: lo que cambia la sesión y queda en la auditoría.
function sessionActions(platform: Platform, db: Kysely<DB>) {
  const { clock, audit } = platform;
  const { data, sessions, current } = connectSessions(platform, db);
  return {
    // Abre la sesión del dispositivo (cerrando la anterior), deja la cookie y lo anota.
    async signIn(c: Context, deviceId: string, method: SignInMethod): Promise<void> {
      const now = clock.now();
      const token = newToken();
      const session: StoredSession = {
        id: newId(clock),
        deviceId,
        method,
        createdAt: now,
        lastSeenAt: now,
      };
      sessions.forget(await openSession(db, session, tokenHash(token)));
      sessions.remember(token, session);
      writeSessionCookie(c, token, signInSettings.sessions.maxMs);
      audit.record({ type: 'signed-in', data: { method, deviceId } });
    },
    // Cierra la sesión del pedido, si tiene, y borra la cookie (R3.4).
    async signOut(c: Context): Promise<void> {
      const session = await current(c);
      if (session) {
        await data.close(session.id, clock.now());
        sessions.forget([session.id]);
        audit.record({ type: 'signed-out', data: { deviceId: session.deviceId } });
      }
      clearSessionCookie(c);
    },
    // Un intento que no entra: se anota sin ningún dato de la cuenta que lo intentó (R1.2).
    reject(c: Context, status: 401 | 403, error: string, method: SignInMethod): Response {
      audit.record({ type: 'sign-in-rejected', data: { method, reason: error } });
      return fail(c, status, error);
    },
  };
}

export function createSignInContext(platform: Platform, googleKeys: GoogleVerifier['keys']) {
  const { config, clock } = platform;
  const db = platform.db as Kysely<DB>;
  const rp: RelyingParty = {
    id: new URL(config.PUBLIC_ORIGIN).hostname,
    name: signInSettings.relyingPartyName,
    origin: config.PUBLIC_ORIGIN,
  };
  return {
    db,
    rp,
    google: { clientId: config.GOOGLE_CLIENT_ID, keys: googleKeys } satisfies GoogleVerifier,
    nonces: createOneUse(nonceData(db), clock, signInSettings.maxLive),
    attempts: createAttempts(platform.limiter, signInSettings.attempts),
    ...sessionActions(platform, db),
  };
}

export type SignInContext = ReturnType<typeof createSignInContext>;
