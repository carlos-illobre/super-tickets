// Las consultas de los celulares con la huella (01 · R4; 08 · R4): los activos, los quitados que
// todavía se pueden volver atrás y el borrado de los que ya no.
import type { Passkey } from '@carlos-illobre/sign-in/server';
import type { Kysely } from 'kysely';
import type { DB } from './tables.generated.ts';

export type TrustedDeviceRow = {
  id: string;
  deviceId: string;
  deviceName: string;
  createdAt: Date;
  lastUsedAt: Date;
};

const passkeyColumns = [
  'credential_id as credentialId',
  'public_key as publicKey',
  'counter',
  'transports',
] as const;

const toPasskey = (row: {
  credentialId: string;
  publicKey: Uint8Array;
  counter: string;
  transports: string[];
}): Passkey => ({ ...row, counter: Number(row.counter) });

const active = (db: Kysely<DB>) =>
  db.selectFrom('sign_in.trusted_devices').where('removed_at', 'is', null);

export async function devicePasskeys(db: Kysely<DB>, deviceId?: string): Promise<Passkey[]> {
  let query = active(db).select(passkeyColumns);
  if (deviceId !== undefined) query = query.where('device_id', '=', deviceId);
  return (await query.orderBy('created_at').execute()).map(toPasskey);
}

export async function findPasskey(db: Kysely<DB>, credentialId: string) {
  const row = await active(db)
    .select(['id', 'device_id as deviceId', ...passkeyColumns])
    .where('credential_id', '=', credentialId)
    .executeTakeFirst();
  return row && { id: row.id, deviceId: row.deviceId, passkey: toPasskey(row) };
}

export const markUsed = async (db: Kysely<DB>, id: string, counter: number, at: Date) => {
  await db
    .updateTable('sign_in.trusted_devices')
    .set({ counter, last_used_at: at })
    .where('id', '=', id)
    .execute();
};

export const addTrustedDevice = async (
  db: Kysely<DB>,
  device: Omit<TrustedDeviceRow, 'lastUsedAt'>,
  passkey: Passkey,
) => {
  await db
    .insertInto('sign_in.trusted_devices')
    .values({
      id: device.id,
      credential_id: passkey.credentialId,
      public_key: passkey.publicKey,
      counter: passkey.counter,
      transports: passkey.transports,
      device_id: device.deviceId,
      device_name: device.deviceName,
      created_at: device.createdAt,
      last_used_at: device.createdAt,
    })
    .execute();
};

export const listTrustedDevices = (db: Kysely<DB>): Promise<TrustedDeviceRow[]> =>
  active(db)
    .select([
      'id',
      'device_id as deviceId',
      'device_name as deviceName',
      'created_at as createdAt',
      'last_used_at as lastUsedAt',
    ])
    .orderBy('created_at')
    .execute();

// Marca la huella como quitada; devuelve si estaba activa.
export async function removeTrustedDevice(db: Kysely<DB>, id: string, at: Date) {
  const removed = await db
    .updateTable('sign_in.trusted_devices')
    .set({ removed_at: at })
    .where('id', '=', id)
    .where('removed_at', 'is', null)
    .executeTakeFirst();
  return removed.numUpdatedRows > 0n;
}

// Vuelve una huella quitada después de `since`; devuelve si había una.
export async function restoreTrustedDevice(db: Kysely<DB>, id: string, since: Date) {
  const restored = await db
    .updateTable('sign_in.trusted_devices')
    .set({ removed_at: null })
    .where('id', '=', id)
    .where('removed_at', '>=', since)
    .executeTakeFirst();
  return restored.numUpdatedRows > 0n;
}

// Borra las huellas quitadas antes de `before`: ya no se pueden volver atrás.
export const purgeRemoved = async (db: Kysely<DB>, before: Date) => {
  await db.deleteFrom('sign_in.trusted_devices').where('removed_at', '<', before).execute();
};
