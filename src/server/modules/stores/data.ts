// Las consultas de los comercios y las sucursales (diseño de stores). Reciben la transacción de quien
// guarda la compra.
import { newId } from '@carlos-illobre/server-kit';
import { normalizeText } from '@super-tickets/shared/text';
import type { Kysely } from 'kysely';
import type { DB } from './tables.generated.ts';

export type Db = Kysely<DB>;
type Clock = Parameters<typeof newId>[0];

// El comercio de ese CUIT o, sin CUIT, el sin CUIT de ese nombre; si no hay, lo crea.
export async function findOrCreateStore(
  db: Db,
  clock: Clock,
  { taxId, name }: { taxId: string | null; name: string },
) {
  const nameKey = normalizeText(name);
  const found = await db
    .selectFrom('stores.stores')
    .select(['id', 'orphaned_at'])
    .$if(taxId !== null, (q) => q.where('tax_id', '=', taxId))
    .$if(taxId === null, (q) => q.where('tax_id', 'is', null).where('name_key', '=', nameKey))
    .executeTakeFirst();
  if (found?.orphaned_at === null) return found.id;
  // Uno sin compras no se reutiliza: se borra, con sus sucursales, y nace de nuevo (R1.5).
  if (found) await db.deleteFrom('stores.stores').where('id', '=', found.id).execute();
  const id = newId(clock);
  await db
    .insertInto('stores.stores')
    .values({ id, tax_id: taxId, name, read_name: name, name_key: nameKey })
    .execute();
  return id;
}

export type BranchKey = { kind: 'number' | 'address'; key: string };

// La sucursal del comercio que reconoce esa clave; si no hay, la crea con su nombre.
export async function findOrCreateBranch(
  db: Db,
  clock: Clock,
  storeId: string,
  { key, name }: { key: BranchKey; name: string },
) {
  return (
    (await branchByKeys(db, storeId, [key])) ??
    (await createBranch(db, clock, storeId, name, [key]))
  );
}

export async function createBranch(
  db: Db,
  clock: Clock,
  storeId: string,
  name: string,
  keys: BranchKey[],
) {
  const id = newId(clock);
  await db.insertInto('stores.branches').values({ id, store_id: storeId, name }).execute();
  await db
    .insertInto('stores.branch_keys')
    .values(keys.map((key) => ({ branch_id: id, store_id: storeId, ...key })))
    .execute();
  return id;
}

// Una sucursal con su nombre y lo que la reconoce: primero el número (el orden del tipo).
export async function branchWithKeys(db: Db, branchId: string) {
  const branch = await db
    .selectFrom('stores.branches')
    .select('name')
    .where('id', '=', branchId)
    .executeTakeFirstOrThrow();
  const keys = await db
    .selectFrom('stores.branch_keys')
    .select(['kind', 'key'])
    .where('branch_id', '=', branchId)
    .orderBy('kind')
    .execute();
  return { name: branch.name, keys: keys as BranchKey[] };
}

// La sucursal del comercio que reconoce alguna de esas claves, la del número primero. Una sin
// compras no se reutiliza: se borra (R2.6).
export async function branchByKeys(db: Db, storeId: string, keys: BranchKey[]) {
  for (const key of keys) {
    const found = await db
      .selectFrom('stores.branch_keys')
      .innerJoin('stores.branches', 'stores.branches.id', 'stores.branch_keys.branch_id')
      .select(['branch_id', 'orphaned_at'])
      .where('stores.branch_keys.store_id', '=', storeId)
      .where('kind', '=', key.kind)
      .where('key', '=', key.key)
      .executeTakeFirst();
    if (found?.orphaned_at === null) return found.branch_id;
    if (found) await db.deleteFrom('stores.branches').where('id', '=', found.branch_id).execute();
  }
  return undefined;
}

// Marca (o, con `null`, desmarca) los que se quedaron sin compras.
export async function setOrphaned(
  db: Db,
  table: 'stores.stores' | 'stores.branches',
  ids: readonly string[],
  at: Date | null,
) {
  if (ids.length === 0) return;
  await db
    .updateTable(table)
    .set({ orphaned_at: at })
    .where('id', 'in', ids)
    .$if(at === null, (q) => q.where('orphaned_at', 'is not', null))
    .execute();
}

// Los que siguen existiendo, de esos.
export const existing = (db: Db, table: 'stores.stores' | 'stores.branches', ids: string[]) =>
  db.selectFrom(table).select('id').where('id', 'in', ids).execute();

// La tarea del minuto: borra lo marcado antes de `before`.
export async function purgeOrphans(db: Db, before: Date) {
  await db.deleteFrom('stores.branches').where('orphaned_at', '<', before).execute();
  await db.deleteFrom('stores.stores').where('orphaned_at', '<', before).execute();
}

// Si hay un comercio sin CUIT con ese nombre normalizado (05 · R1.4).
export const withoutTaxIdNamed = (db: Db, nameKey: string) =>
  db
    .selectFrom('stores.stores')
    .select('id')
    .where('tax_id', 'is', null)
    .where('name_key', '=', nameKey)
    .where('orphaned_at', 'is', null)
    .executeTakeFirst();

// El comercio de ese CUIT (03 · R5.1).
export const withTaxId = (db: Db, taxId: string) =>
  db
    .selectFrom('stores.stores')
    .select('id')
    .where('tax_id', '=', taxId)
    .where('orphaned_at', 'is', null)
    .executeTakeFirst();

// El comercio elegido en la revisión, si todavía existe.
export const storeExists = async (db: Db, id: string) =>
  (await db
    .selectFrom('stores.stores')
    .select('id')
    .where('id', '=', id)
    .where('orphaned_at', 'is', null)
    .executeTakeFirst()) !== undefined;

// Todos, por nombre, para elegir el de un ticket (R1.4).
export const allStores = (db: Db) =>
  db
    .selectFrom('stores.stores')
    .select(['id', 'name', 'tax_id'])
    .where('orphaned_at', 'is', null)
    .orderBy('name')
    .execute();

export const storesById = (db: Db, ids: readonly string[]) =>
  db
    .selectFrom('stores.stores')
    .select(['id', 'name', 'read_name', 'tax_id'])
    .where('id', 'in', ids)
    .execute();

export const branchesById = (db: Db, ids: readonly string[]) =>
  db.selectFrom('stores.branches').select(['id', 'name']).where('id', 'in', ids).execute();

// Los que se ven (sin la marca de sin compras), de esos ids o, sin ids, todos.
export const shownStores = (db: Db, ids: readonly string[] | null) =>
  db
    .selectFrom('stores.stores')
    .select(['id', 'name', 'tax_id', 'read_name', 'version'])
    .where('orphaned_at', 'is', null)
    .$if(ids !== null, (q) => q.where('id', 'in', ids as string[]))
    .execute();

// Las sucursales que se ven de un comercio.
export const shownBranches = (db: Db, storeId: string) =>
  db
    .selectFrom('stores.branches')
    .select(['id', 'name', 'version'])
    .where('store_id', '=', storeId)
    .where('orphaned_at', 'is', null)
    .execute();
