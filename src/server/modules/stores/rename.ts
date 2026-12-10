// Cambiar el nombre de un comercio o de una sucursal (05 · R1.3, R2.4; E03, E04): con la versión que se
// vio, y el cambio inverso para «Deshacer». El nombre que leen los tickets (`read_name`, `name_key`) no
// cambia: ningún ticket nuevo se lo vuelve a cambiar, y la cadena que lo creó se sigue reconociendo
// (R1.7). Uno marcado sin compras ya no existe.
import { Refused } from '@carlos-illobre/server-kit';
import type { RenameBody, Renamed } from '@super-tickets/shared/contracts/stores';
import { sql } from 'kysely';
import type { Db } from './data.ts';

type Table = 'stores.stores' | 'stores.branches';

export async function rename(db: Db, table: Table, id: string, body: RenameBody) {
  const before = await db
    .selectFrom(table)
    .select('name')
    .where('id', '=', id)
    .where('orphaned_at', 'is', null)
    .executeTakeFirst();
  if (before === undefined) throw new Refused(404, 'not-found');
  const renamed: Renamed | undefined = await db
    .updateTable(table)
    .set({ name: body.name, version: sql`version + 1` })
    .where('id', '=', id)
    .where('version', '=', body.version)
    .returning(['id', 'name', 'version'])
    .executeTakeFirst();
  if (renamed === undefined) throw new Refused(409, 'stale');
  return { renamed, undo: { name: before.name, version: renamed.version } };
}
