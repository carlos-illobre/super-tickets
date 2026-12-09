// Las consultas de los ajustes (diseño de settings).
import type { Kysely } from 'kysely';
import type { DB } from './tables.generated.ts';

export type Db = Kysely<DB>;

const table = 'settings.settings' as const;

export const readSetting = (db: Db, key: string) =>
  db
    .selectFrom(table)
    .select(['value', 'version'])
    .where('key', '=', key)
    .executeTakeFirstOrThrow();

// Cambia el valor si la versión es la de ahora; devuelve la nueva, o nada si no coincidía.
export async function writeSetting(db: Db, key: string, value: unknown, version: number) {
  const row = await db
    .updateTable(table)
    .set((eb) => ({ value: JSON.stringify(value), version: eb('version', '+', 1) }))
    .where('key', '=', key)
    .where('version', '=', version)
    .returning('version')
    .executeTakeFirst();
  return row?.version;
}
