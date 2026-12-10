// Unir dos sucursales del mismo comercio (05 · R2.5; E08, E12): en una transacción que publica
// «sucursales unidas», así purchases pasa las compras en la misma. La que queda lleva el nombre elegido,
// que es el de una de las dos, y reconoce los números y las direcciones de las dos. Se controla acá, no
// solo en la pantalla.
import { type Events, Refused } from '@carlos-illobre/server-kit';
import type { MergeBranchesBody, Renamed } from '@super-tickets/shared/contracts/stores';
import { type Kysely, sql } from 'kysely';
import type { Db } from './data.ts';
import type { StoreEvents } from './events.ts';

const shownBranchesById = (db: Db, ids: string[]) =>
  db
    .selectFrom('stores.branches')
    .select(['id', 'store_id', 'name'])
    .where('id', 'in', ids)
    .where('orphaned_at', 'is', null)
    .execute();

async function absorbBranch(db: Db, { keepId, removeId, keepName }: MergeBranchesBody) {
  await db
    .updateTable('stores.branch_keys')
    .set({ branch_id: keepId })
    .where('branch_id', '=', removeId)
    .execute();
  await db.deleteFrom('stores.branches').where('id', '=', removeId).execute();
  return db
    .updateTable('stores.branches')
    .set({ name: keepName, version: sql`version + 1` })
    .where('id', '=', keepId)
    .returning(['id', 'name', 'version'])
    .executeTakeFirstOrThrow();
}

export async function mergeBranches(
  deps: { db: Db; events: Events<StoreEvents> },
  body: MergeBranchesBody,
): Promise<{ branch: Renamed }> {
  const { keepId, removeId, keepName } = body;
  return deps.events.transaction(deps.db as Kysely<unknown>, async (trx, publish) => {
    const found = await shownBranchesById(trx as Db, [keepId, removeId]);
    const keep = found.find((each) => each.id === keepId);
    const remove = found.find((each) => each.id === removeId);
    if (keep === undefined || remove === undefined) throw new Refused(404, 'not-found');
    const sameStore = keepId !== removeId && keep.store_id === remove.store_id;
    if (!sameStore || ![keep.name, remove.name].includes(keepName))
      throw new Refused(422, 'not-mergeable');
    await publish('branches-merged', { keepId, removeId });
    return { branch: await absorbBranch(trx as Db, body) };
  });
}
