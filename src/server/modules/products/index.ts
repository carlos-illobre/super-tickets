// La fachada de los productos (diseño de products): une cada ítem de una compra con su producto, o lo
// crea, con la transacción de quien guarda (06 · R1.1–R1.4, R2), y da el nombre y la unidad para
// mostrarlos en otras pantallas.
import { type Clock, newId } from '@carlos-illobre/server-kit';
import type { Kysely } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import { type Db, findByKeys, insertProducts, type NewProduct, productsById } from './data.ts';
import { keyText, newProductName, type ProductInput, productKey, searchText } from './rules.ts';
import { productsSchema } from './schema.ts';

export type { ProductInput } from './rules.ts';

export type ProductSummary = { name: string; unit: 'unit' | 'kg' };

export type Products = {
  // El producto de cada ítem, en el mismo orden.
  resolveMany(items: ProductInput[], storeId: string, trx: Kysely<unknown>): Promise<string[]>;
  summaries(ids: readonly string[]): Promise<Map<string, ProductSummary>>;
};

export function productsModule() {
  let platform: { db: Db; clock: Clock } | undefined;
  const ready = () => platform as { db: Db; clock: Clock };
  const products: Products = {
    async resolveMany(items, storeId, trx) {
      const db = trx as Db;
      const keys = items.map(productKey);
      const known = await findByKeys(
        db,
        storeId,
        keys.filter((key) => key !== null),
      );
      const created: NewProduct[] = [];
      const ids = items.map((item, index) => {
        const key = keys[index] ?? null;
        const found = key === null ? undefined : known.get(keyText(key));
        if (found !== undefined) return found;
        const id = newId(ready().clock);
        created.push({
          id,
          storeId,
          key,
          name: newProductName(item),
          unit: item.unit,
          searchText: searchText(item),
        });
        if (key !== null) known.set(keyText(key), id);
        return id;
      });
      await insertProducts(db, created);
      return ids;
    },
    async summaries(ids) {
      if (ids.length === 0) return new Map();
      const rows = await productsById(ready().db, ids);
      return new Map(
        rows.map((row) => [row.id, { name: row.name, unit: row.unit as ProductSummary['unit'] }]),
      );
    },
  };
  const module: ServerModule = {
    name: 'products',
    schema: productsSchema,
    register(registered: Platform) {
      platform = { db: registered.db as Db, clock: registered.clock };
    },
  };
  return { module, products };
}
