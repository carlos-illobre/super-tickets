// Las consultas de los comercios y las sucursales (diseño de stores). Reciben la transacción de quien
// guarda la compra.
import { newId } from '@carlos-illobre/server-kit';
import { normalizeText } from '@supermercado/shared/text';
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
    .select('id')
    .$if(taxId !== null, (q) => q.where('tax_id', '=', taxId))
    .$if(taxId === null, (q) => q.where('tax_id', 'is', null).where('name_key', '=', nameKey))
    .executeTakeFirst();
  if (found) return found.id;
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

// La sucursal del comercio que reconoce alguna de esas claves, la del número primero.
export async function branchByKeys(db: Db, storeId: string, keys: BranchKey[]) {
  for (const key of keys) {
    const found = await db
      .selectFrom('stores.branch_keys')
      .select('branch_id')
      .where('store_id', '=', storeId)
      .where('kind', '=', key.kind)
      .where('key', '=', key.key)
      .executeTakeFirst();
    if (found) return found.branch_id;
  }
  return undefined;
}

// Si hay un comercio sin CUIT con ese nombre normalizado (05 · R1.4).
export const withoutTaxIdNamed = (db: Db, nameKey: string) =>
  db
    .selectFrom('stores.stores')
    .select('id')
    .where('tax_id', 'is', null)
    .where('name_key', '=', nameKey)
    .executeTakeFirst();

// El comercio de ese CUIT (03 · R5.1).
export const withTaxId = (db: Db, taxId: string) =>
  db.selectFrom('stores.stores').select('id').where('tax_id', '=', taxId).executeTakeFirst();

// El comercio elegido en la revisión, si todavía existe.
export const storeExists = async (db: Db, id: string) =>
  (await db.selectFrom('stores.stores').select('id').where('id', '=', id).executeTakeFirst()) !==
  undefined;

// Todos, por nombre, para elegir el de un ticket (R1.4).
export const allStores = (db: Db) =>
  db.selectFrom('stores.stores').select(['id', 'name', 'tax_id']).orderBy('name').execute();

export const storesById = (db: Db, ids: readonly string[]) =>
  db
    .selectFrom('stores.stores')
    .select(['id', 'name', 'read_name'])
    .where('id', 'in', ids)
    .execute();

export const branchesById = (db: Db, ids: readonly string[]) =>
  db.selectFrom('stores.branches').select(['id', 'name']).where('id', 'in', ids).execute();
