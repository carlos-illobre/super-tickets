// Las consultas de los productos (diseño de products). Reciben la transacción de quien guarda la
// compra.
import type { Kysely } from 'kysely';
import type { ProductKey } from './rules.ts';
import type { DB } from './tables.generated.ts';

export type Db = Kysely<DB>;

// Los productos que ya reconocen esas claves, como `clave → id`.
export async function findByKeys(db: Db, storeId: string, keys: ProductKey[]) {
  const barcodes = keys.filter((key) => key.kind === 'barcode').map((key) => key.key);
  const others = keys.filter((key) => key.kind !== 'barcode');
  const found = new Map<string, string>();
  if (barcodes.length > 0) {
    const rows = await db
      .selectFrom('products.products')
      .select(['id', 'barcode'])
      .where('barcode', 'in', barcodes)
      .execute();
    for (const row of rows) found.set(`barcode:${row.barcode}`, row.id);
  }
  if (others.length > 0) {
    const rows = await db
      .selectFrom('products.product_keys')
      .select(['product_id', 'kind', 'key'])
      .where('store_id', '=', storeId)
      .where((eb) =>
        eb.or(
          others.map((key) =>
            eb.and([eb('kind', '=', key.kind as 'description'), eb('key', '=', key.key)]),
          ),
        ),
      )
      .execute();
    for (const row of rows) found.set(`${row.kind}:${row.key}`, row.product_id);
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

export const productsById = (db: Db, ids: readonly string[]) =>
  db
    .selectFrom('products.products')
    .select(['id', 'name', 'unit'])
    .where('id', 'in', ids)
    .execute();
