// La fachada de los comercios (diseño de stores): busca o crea el comercio y la sucursal de una
// compra al guardarla, con la transacción de quien guarda (05 · R1.1, R1.2, R2.1–R2.3), y lo que
// hace falta para mostrarlos en otras pantallas. Registra las rutas de Comercios (05 · pantallas 1 y
// 2): lo que lee de las compras llega por su puerto (`PurchaseFacts`); al unir dos sucursales publica
// «sucursales unidas».
import type { Clock, Events } from '@carlos-illobre/server-kit';
import { normalizeText } from '@super-tickets/shared/text';
import type { Kysely } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import {
  branchByKeys,
  branchesById,
  branchWithKeys,
  createBranch,
  type Db,
  existing,
  findOrCreateBranch,
  findOrCreateStore,
  purgeOrphans,
  setOrphaned,
  storeExists,
  storesById,
  withoutTaxIdNamed,
  withTaxId,
} from './data.ts';
import type { StoreEvents } from './events.ts';
import type { PurchaseFacts } from './facts.ts';
import { addRoutes } from './routes.ts';
import {
  branchKey,
  branchName,
  newStoreName,
  orphanLifeMs,
  type StoreInput,
  type StoreSummary,
} from './rules.ts';
import { storesSchema } from './schema.ts';

export type { StoreEvents } from './events.ts';
export type { BranchStats, PurchaseFacts, StoreStats } from './facts.ts';
export { type Chain, chainOf, type Logo, type StoreInput, type StoreSummary } from './rules.ts';

// Al unir dos sucursales, publica «sucursales unidas» (R2.5).
export type StoresDeps = { facts: PurchaseFacts; events: Events<StoreEvents> };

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
  // Los que se quedaron sin compras: dejan de verse y la tarea del minuto los borra (R1.5, R2.6).
  markOrphaned(orphans: StoreOrphans, trx: Kysely<unknown>): Promise<void>;
  // «Deshacer» les saca la marca; dice si siguen todos.
  reclaim(orphans: StoreOrphans, trx: Kysely<unknown>): Promise<boolean>;
};

export type StoreOrphans = { storeIds: string[]; branchIds: string[] };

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

async function mark(db: Db, { storeIds, branchIds }: StoreOrphans, at: Date | null) {
  await setOrphaned(db, 'stores.stores', storeIds, at);
  await setOrphaned(db, 'stores.branches', branchIds, at);
}

async function reclaim(db: Db, orphans: StoreOrphans) {
  await mark(db, orphans, null);
  const count = async (table: 'stores.stores' | 'stores.branches', ids: string[]) =>
    ids.length === 0 ? 0 : (await existing(db, table, ids)).length;
  const found =
    (await count('stores.stores', orphans.storeIds)) +
    (await count('stores.branches', orphans.branchIds));
  return found === new Set([...orphans.storeIds, ...orphans.branchIds]).size;
}

export function storesModule(deps: StoresDeps) {
  let platform: { db: Db; clock: Clock } | undefined;
  const ready = () => platform as { db: Db; clock: Clock };
  const stores: Stores = {
    resolve: (input, trx) => resolveStore(trx as Db, ready().clock, input),
    async summaries(ids, trx) {
      if (ids.length === 0) return new Map();
      const rows = await storesById((trx as Db | undefined) ?? ready().db, ids);
      return new Map(
        rows.map((row) => [row.id, { name: row.name, readName: row.read_name, taxId: row.tax_id }]),
      );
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
    markOrphaned: (orphans, trx) => mark(trx as Db, orphans, ready().clock.now()),
    reclaim: (orphans, trx) => reclaim(trx as Db, orphans),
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
      const { db, clock } = platform;
      registered.jobs.add('stores-orphans', () =>
        purgeOrphans(db, new Date(clock.now().getTime() - orphanLifeMs)),
      );
      addRoutes(registered, { ...platform, ...deps });
    },
  };
  return { module, stores };
}
