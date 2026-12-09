// La fachada de los productos (diseño de products): une cada ítem de una compra con su producto, o lo
// crea, con la transacción de quien guarda (06 · R1.1–R1.4, R2), y da el nombre y la unidad para
// mostrarlos en otras pantallas. Registra las rutas de Productos (R2.1, R3, R4, R5): lo que lee de
// las compras llega por su puerto (`PurchaseFacts`), y unir publica «productos unidos».
import { type Clock, type Events, newId } from '@carlos-illobre/server-kit';
import type { Kysely } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { Stores } from '../stores/index.ts';
import {
  type Db,
  deleteProducts,
  findByKeys,
  insertProducts,
  type NewProduct,
  productsById,
  purgeOrphans,
  setOrphaned,
} from './data.ts';
import type { ProductEvents } from './events.ts';
import type { PurchaseFacts } from './facts.ts';
import { addRoutes } from './routes.ts';
import {
  keyText,
  newProductName,
  orphanLifeMs,
  type ProductInput,
  type ProductKey,
  productKey,
  searchText,
} from './rules.ts';
import { productsSchema } from './schema.ts';

export type { ProductEvents } from './events.ts';
export type { ProductItem, ProductStats, PurchaseFacts } from './facts.ts';
export type { ProductInput } from './rules.ts';

export type ProductsDeps = {
  facts: PurchaseFacts;
  stores: Stores;
  events: Events<ProductEvents>;
};

export type ProductSummary = { name: string; unit: 'unit' | 'kg' };

export type Products = {
  // El producto de cada ítem, en el mismo orden. Uno marcado sin compras no se reutiliza: se borra y
  // nace de nuevo (R1.7, E19).
  resolveMany(items: ProductInput[], storeId: string, trx: Kysely<unknown>): Promise<string[]>;
  summaries(ids: readonly string[]): Promise<Map<string, ProductSummary>>;
  // Los que se quedaron sin compras: dejan de verse y la tarea del minuto los borra (R1.7).
  markOrphaned(ids: readonly string[], trx: Kysely<unknown>): Promise<void>;
  // «Deshacer» les saca la marca; dice si siguen todos.
  reclaim(ids: readonly string[], trx: Kysely<unknown>): Promise<boolean>;
};

// Los que ya reconocen esas claves, como `clave → id`; los marcados sin compras se borran (R1.7).
async function knownProducts(db: Db, storeId: string, keys: ProductKey[]) {
  const found = await findByKeys(db, storeId, keys);
  const orphans = [...found.values()].filter((each) => each.orphaned).map((each) => each.id);
  if (orphans.length > 0) await deleteProducts(db, orphans);
  return new Map(
    [...found].flatMap(([key, each]) => (each.orphaned ? [] : [[key, each.id] as const])),
  );
}

async function reclaim(db: Db, ids: readonly string[]) {
  if (ids.length === 0) return true;
  await setOrphaned(db, ids, null);
  return (await productsById(db, ids)).length === new Set(ids).size;
}

// La tarea del minuto: borra lo que lleva más de un minuto sin compras (R1.7).
const purgeEveryMinute = ({ jobs, clock }: Platform, db: Db) =>
  jobs.add('products-orphans', () =>
    purgeOrphans(db, new Date(clock.now().getTime() - orphanLifeMs)),
  );

// El producto de cada ítem: el que reconoce su clave o uno nuevo, una sola vez por clave.
async function resolveMany(db: Db, clock: Clock, items: ProductInput[], storeId: string) {
  const keys = items.map(productKey);
  const known = await knownProducts(
    db,
    storeId,
    keys.filter((key) => key !== null),
  );
  const created: NewProduct[] = [];
  const ids = items.map((item, index) => {
    const key = keys[index] ?? null;
    const found = key === null ? undefined : known.get(keyText(key));
    if (found !== undefined) return found;
    const id = newId(clock);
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
}

export function productsModule(deps: ProductsDeps) {
  let platform: { db: Db; clock: Clock } | undefined;
  const ready = () => platform as { db: Db; clock: Clock };
  const products: Products = {
    resolveMany: (items, storeId, trx) => resolveMany(trx as Db, ready().clock, items, storeId),
    markOrphaned: (ids, trx) => setOrphaned(trx as Db, ids, ready().clock.now()),
    reclaim: (ids, trx) => reclaim(trx as Db, ids),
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
      purgeEveryMinute(registered, platform.db);
      addRoutes(registered, { ...deps, ...platform });
    },
  };
  return { module, products };
}
