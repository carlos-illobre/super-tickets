// La fachada de los comercios (diseño de stores): busca o crea el comercio y la sucursal de una
// compra al guardarla, con la transacción de quien guarda (05 · R1.1, R1.2, R2.1–R2.3), y lo que
// hace falta para mostrarlos en otras pantallas.
import type { Clock } from '@carlos-illobre/server-kit';
import { normalizeText } from '@supermercado/shared/text';
import type { Kysely } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import {
  branchByKeys,
  branchesById,
  branchWithKeys,
  createBranch,
  type Db,
  findOrCreateBranch,
  findOrCreateStore,
  storeExists,
  storesById,
  withoutTaxIdNamed,
  withTaxId,
} from './data.ts';
import { addRoutes } from './routes.ts';
import {
  branchKey,
  branchName,
  newStoreName,
  type StoreInput,
  type StoreSummary,
} from './rules.ts';
import { storesSchema } from './schema.ts';

export { type Chain, chainOf, type StoreInput, type StoreSummary } from './rules.ts';

export type Stores = {
  resolve(
    input: StoreInput,
    trx: Kysely<unknown>,
  ): Promise<{ storeId: string; branchId: string | null }>;
  // Con la transacción de quien guarda, ve el comercio recién creado.
  summaries(ids: readonly string[], trx?: Kysely<unknown>): Promise<Map<string, StoreSummary>>;
  branchNames(ids: readonly string[]): Promise<Map<string, string>>;
  // La sucursal de otro comercio que coincide con esta (su número o, sin número, su dirección), o
  // una nueva igual: al cambiar el comercio de una compra (04 · R4.3; R2.2).
  branchIn(branchId: string, storeId: string, trx: Kysely<unknown>): Promise<string>;
  // El comercio sin CUIT de ese nombre, si hay: un ticket sin CUIT que lo nombra no pasa por
  // revisión por eso (03 · R4.1; R1.4).
  findWithoutTaxIdByName(name: string): Promise<string | null>;
  // El comercio de ese CUIT o, sin CUIT, el sin CUIT de ese nombre, sin crearlo (03 · R5.1).
  find(taxId: string | null, name: string | null): Promise<string | null>;
};

// El comercio elegido, si todavía existe, o el del CUIT o el nombre, y la sucursal que coincide.
async function resolveStore(db: Db, clock: Clock, input: StoreInput) {
  const chosen = input.storeId ?? null;
  const storeId =
    chosen !== null && (await storeExists(db, chosen))
      ? chosen
      : await findOrCreateStore(db, clock, { taxId: input.taxId, name: newStoreName(input) });
  const key = branchKey(input);
  const branchId =
    key === null
      ? null
      : await findOrCreateBranch(db, clock, storeId, { key, name: branchName(input) });
  return { storeId, branchId };
}

export function storesModule() {
  let platform: { db: Db; clock: Clock } | undefined;
  const ready = () => platform as { db: Db; clock: Clock };
  const stores: Stores = {
    resolve: (input, trx) => resolveStore(trx as Db, ready().clock, input),
    async summaries(ids, trx) {
      if (ids.length === 0) return new Map();
      const rows = await storesById((trx as Db | undefined) ?? ready().db, ids);
      return new Map(rows.map((row) => [row.id, { name: row.name, readName: row.read_name }]));
    },
    async branchNames(ids) {
      if (ids.length === 0) return new Map();
      const rows = await branchesById(ready().db, ids);
      return new Map(rows.map((row) => [row.id, row.name]));
    },
    async branchIn(branchId, storeId, trx) {
      const db = trx as Db;
      const { name, keys } = await branchWithKeys(db, branchId);
      const found = await branchByKeys(db, storeId, keys);
      return found ?? (await createBranch(db, ready().clock, storeId, name, keys));
    },
    findWithoutTaxIdByName: async (name) =>
      (await withoutTaxIdNamed(ready().db, normalizeText(name)))?.id ?? null,
    async find(taxId, name) {
      if (taxId !== null) return (await withTaxId(ready().db, taxId))?.id ?? null;
      return name === null ? null : stores.findWithoutTaxIdByName(name);
    },
  };
  const module: ServerModule = {
    name: 'stores',
    schema: storesSchema,
    register(registered: Platform) {
      platform = { db: registered.db as Db, clock: registered.clock };
      addRoutes(registered, platform.db);
    },
  };
  return { module, stores };
}
