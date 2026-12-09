// Las consultas de entrar (diseño de sign-in): la cuenta, las sesiones y lo de un solo uso. Las de los
// celulares con la huella están en devices-data.ts.
import type { OneUseData, SessionData } from '@carlos-illobre/sign-in/server';
import type { Kysely } from 'kysely';
import type { DB, SignInMethod, SignInPurpose } from './tables.generated.ts';

export type StoredSession = {
  id: string;
  deviceId: string;
  method: SignInMethod;
  createdAt: Date;
  lastSeenAt: Date;
};

// Lo que se guarda junto a un `nonce` o un desafío.
export type NonceUse = {
  purpose: SignInPurpose;
  deviceId: string | null;
  deviceName: string | null;
};

export const ownerSubject = async (db: Kysely<DB>): Promise<string | null> =>
  (await db.selectFrom('sign_in.owner').select('google_sub').executeTakeFirstOrThrow()).google_sub;

export const saveOwnerSubject = async (db: Kysely<DB>, subject: string, at: Date) => {
  await db.updateTable('sign_in.owner').set({ google_sub: subject, updated_at: at }).execute();
};

export function sessionData(db: Kysely<DB>): SessionData<StoredSession> {
  return {
    findOpen: (hash) =>
      db
        .selectFrom('sign_in.sessions')
        .select([
          'id',
          'device_id as deviceId',
          'method',
          'created_at as createdAt',
          'last_seen_at as lastSeenAt',
        ])
        .where('token_hash', '=', hash)
        .where('closed_at', 'is', null)
        .executeTakeFirst(),
    touch: async (id, at) => {
      await db
        .updateTable('sign_in.sessions')
        .set({ last_seen_at: at })
        .where('id', '=', id)
        .execute();
    },
    close: async (id, at) => {
      await db
        .updateTable('sign_in.sessions')
        .set({ closed_at: at })
        .where('id', '=', id)
        .execute();
    },
  };
}

// Abre una sesión y cierra las que seguían abiertas en ese dispositivo; devuelve las cerradas.
export async function openSession(
  db: Kysely<DB>,
  session: StoredSession,
  hash: Uint8Array,
): Promise<string[]> {
  return db.transaction().execute(async (trx) => {
    const closed = await trx
      .updateTable('sign_in.sessions')
      .set({ closed_at: session.createdAt })
      .where('device_id', '=', session.deviceId)
      .where('closed_at', 'is', null)
      .returning('id')
      .execute();
    await trx
      .insertInto('sign_in.sessions')
      .values({
        id: session.id,
        token_hash: hash,
        device_id: session.deviceId,
        method: session.method,
        created_at: session.createdAt,
        last_seen_at: session.lastSeenAt,
      })
      .execute();
    return closed.map(({ id }) => id);
  });
}

export function nonceData(db: Kysely<DB>): OneUseData<NonceUse> {
  return {
    removeExpired: async (now) => {
      await db.deleteFrom('sign_in.nonces').where('expires_at', '<=', now).execute();
    },
    countLive: async (now) =>
      Number(
        (
          await db
            .selectFrom('sign_in.nonces')
            .select((eb) => eb.fn.countAll<number>().as('live'))
            .where('expires_at', '>', now)
            .executeTakeFirstOrThrow()
        ).live,
      ),
    insert: async (value, expiresAt, use) => {
      await db
        .insertInto('sign_in.nonces')
        .values({
          value,
          purpose: use.purpose,
          device_id: use.deviceId,
          device_name: use.deviceName,
          expires_at: expiresAt,
        })
        .execute();
    },
    take: async (value, now) =>
      db
        .deleteFrom('sign_in.nonces')
        .where('value', '=', value)
        .where('expires_at', '>', now)
        .returning(['purpose', 'device_id as deviceId', 'device_name as deviceName'])
        .executeTakeFirst(),
  };
}
