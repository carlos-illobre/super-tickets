// Las consultas de los productos (diseño de products). Reciben la transacción de quien guarda la
// compra.
import { type Kysely, sql } from 'kysely';
import type { ProductKey } from './rules.ts';
import type { DB } from './tables.generated.ts';

export type Db = Kysely<DB>;

// Marca los que se quedaron sin compras (R1.7) o, con «Deshacer», les saca la marca.
export async function setOrphaned(db: Db, ids: readonly string[], at: Date | null) {
  if (ids.length === 0) return;
  await db
    .updateTable('products.products')
    .set({ orphaned_at: at })
    .where('id', 'in', ids)
    .$if(at === null, (q) => q.where('orphaned_at', 'is not', null))
    .execute();
}

// La tarea del minuto: borra lo marcado hace más de un minuto, con sus claves.
export async function purgeOrphans(db: Db, before: Date) {
  await db.deleteFrom('products.products').where('orphaned_at', '<', before).execute();
}

const entry = (id: string, orphanedAt: Date | null) => ({ id, orphaned: orphanedAt !== null });

// Los productos que ya reconocen esas claves, como `clave → { id, orphaned }`.
export async function findByKeys(db: Db, storeId: string, keys: ProductKey[]) {
  const barcodes = keys.filter((key) => key.kind === 'barcode').map((key) => key.key);
  const others = keys.filter((key) => key.kind !== 'barcode');
  const found = new Map<string, { id: string; orphaned: boolean }>();
  if (barcodes.length > 0) {
    const rows = await db
      .selectFrom('products.products')
      .select(['id', 'barcode', 'orphaned_at'])
      .where('barcode', 'in', barcodes)
      .execute();
    for (const row of rows) found.set(`barcode:${row.barcode}`, entry(row.id, row.orphaned_at));
  }
  if (others.length > 0) {
    const rows = await db
      .selectFrom('products.product_keys')
      .innerJoin('products.products', 'products.products.id', 'product_id')
      .select(['product_id', 'kind', 'key', 'orphaned_at'])
      .where('products.product_keys.store_id', '=', storeId)
      .where((eb) =>
        eb.or(
          others.map((key) =>
            eb.and([eb('kind', '=', key.kind as 'description'), eb('key', '=', key.key)]),
          ),
        ),
      )
      .execute();
    for (const row of rows)
      found.set(`${row.kind}:${row.key}`, entry(row.product_id, row.orphaned_at));
  }
  return found;
}

export type NewProduct = {
  id: string;
  storeId: string;
  key: ProductKey | null;
  name: string;
  unit: 'unit' | 'kg';
  searchText: string;
};

export async function insertProducts(db: Db, products: NewProduct[]) {
  if (products.length === 0) return;
  await db
    .insertInto('products.products')
    .values(
      products.map((product) => ({
        id: product.id,
        barcode: product.key?.kind === 'barcode' ? product.key.key : null,
        store_id: product.key?.kind === 'barcode' ? null : product.storeId,
        name: product.name,
        unit: product.unit,
        search_text: product.searchText,
      })),
    )
    .execute();
  const keys = products.flatMap(({ id, storeId, key }) =>
    key === null || key.kind === 'barcode'
      ? []
      : [{ product_id: id, store_id: storeId, kind: key.kind, key: key.key }],
  );
  if (keys.length > 0) await db.insertInto('products.product_keys').values(keys).execute();
}

export const deleteProducts = (db: Db, ids: readonly string[]) =>
  db.deleteFrom('products.products').where('id', 'in', ids).execute();

export const productsById = (db: Db, ids: readonly string[]) =>
  db
    .selectFrom('products.products')
    .select(['id', 'name', 'unit'])
    .where('id', 'in', ids)
    .execute();

// Lo que muestran la lista y el detalle de un producto (06 · R4.3; pantalla 2), sin los marcados sin
// compras, que ya no existen para Carlos.
const shown = (db: Db) =>
  db
    .selectFrom('products.products')
    .select(['id', 'name', 'unit', 'barcode', 'store_id', 'search_text', 'version'])
    .where('orphaned_at', 'is', null);

export type ProductRecord = Awaited<ReturnType<ReturnType<typeof shown>['execute']>>[number];

// R4.1: cada palabra es el comienzo de alguna palabra de lo que encuentra la búsqueda. El primer
// `like` usa el índice de trigramas; el segundo mira que empiece una palabra. Las palabras ya vienen
// normalizadas: solo letras y números, sin comodines de `like`.
export const searchProducts = (db: Db, words: readonly string[]) =>
  shown(db)
    .where((eb) =>
      eb.and(
        words.flatMap((word) => [
          eb('search_text', 'like', `%${word}%`),
          eb(sql<string>`' ' || search_text`, 'like', `% ${word}%`),
        ]),
      ),
    )
    .execute();

export const shownById = (db: Db, ids: readonly string[]) =>
  ids.length === 0 ? Promise.resolve([]) : shown(db).where('id', 'in', ids).execute();

// Los códigos internos que reconocen al producto (más de uno si se unió con otro, R3.4).
export const internalCodesOf = async (db: Db, id: string) =>
  (
    await db
      .selectFrom('products.product_keys')
      .select('key')
      .where('product_id', '=', id)
      .where('kind', '=', 'internal-code')
      .orderBy('key')
      .execute()
  ).map((row) => row.key);

// El nombre nuevo, con la versión que se vio; nada si no coincide (R2.1).
export const renameProduct = (
  db: Db,
  {
    id,
    version,
    name,
    searchText,
  }: { id: string; version: number; name: string; searchText: string },
) =>
  db
    .updateTable('products.products')
    .set({ name, search_text: searchText, version: sql`version + 1` })
    .where('id', '=', id)
    .where('version', '=', version)
    .where('orphaned_at', 'is', null)
    .returning(['id', 'name', 'unit', 'barcode', 'store_id', 'search_text', 'version'])
    .executeTakeFirst();

// Los del mismo comercio sin código de barras, salvo ese: con los que se puede unir (R3.1).
export const sameStoreWithoutBarcode = (db: Db, storeId: string, exceptId: string) =>
  shown(db)
    .where('store_id', '=', storeId)
    .where('barcode', 'is', null)
    .where('id', '!=', exceptId)
    .execute();

// Unir (R3.4): las claves de `removeId` pasan a `keepId`, que encuentra también lo del otro, y
// `removeId` se borra.
export async function absorb(db: Db, keepId: string, removeId: string, searchText: string) {
  await db
    .updateTable('products.product_keys')
    .set({ product_id: keepId })
    .where('product_id', '=', removeId)
    .execute();
  await db
    .updateTable('products.products')
    .set({ search_text: searchText, version: sql`version + 1` })
    .where('id', '=', keepId)
    .execute();
  await db.deleteFrom('products.products').where('id', '=', removeId).execute();
}
