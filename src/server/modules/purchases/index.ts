// La fachada de las compras (diseño de purchases): guardar una compra leída en una transacción con
// el candado de guardar (save.ts) y publicar «compra guardada» (arquitectura, «Los eventos»); y lo
// que otros muestran de una compra.
import { type Clock, type Events, Refused } from '@carlos-illobre/server-kit';
import type { PricedItem, PurchaseTotal } from '@super-tickets/shared/analysis';
import type { PurchaseChange, PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import type { LocalDate, Month } from '@super-tickets/shared/time';
import type { Kysely, Transaction } from 'kysely';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { ProductEvents, ProductItem, ProductStats, Products } from '../products/index.ts';
import type { Settings } from '../settings/index.ts';
import type { BranchStats, StoreEvents, StoreStats, Stores } from '../stores/index.ts';
import { correctPurchase } from './correct.ts';
import { anyPurchase, type Db, findDuplicate } from './data.ts';
import { loadDetail, summariesOf } from './detail.ts';
import type { PurchaseEvents } from './events.ts';
import { allForExport, type ExportPurchase, exportCounts } from './export-data.ts';
import { firstMonth, itemsBetween, totalsBetween } from './facts.ts';
import { monthList } from './list.ts';
import { itemsOfProduct, moveItems, productStats } from './product-facts.ts';
import { dropPurchase } from './remove.ts';
import { addRoutes } from './routes.ts';
import { Duplicate, type SavedSummary, type SaveInput, writePurchase } from './save.ts';
import { purchasesSchema } from './schema.ts';
import { branchStats, moveBranch, storeStats } from './store-facts.ts';

export type { PurchaseEvents } from './events.ts';
export type { ExportPurchase } from './export-data.ts';
export type { ReceiptCopy, SavedSummary, SaveInput } from './save.ts';

export type SaveResult =
  | { saved: true; purchaseId: string; summary: SavedSummary }
  | { saved: false; duplicateOf: string };

// Lo que guarda quien llama, en la misma transacción.
export type AlsoInSave = (
  trx: Transaction<unknown>,
  saved: { purchaseId: string; summary: SavedSummary },
) => Promise<void>;

export type Purchases = {
  save(input: SaveInput, also?: AlsoInSave): Promise<SaveResult>;
  // La compra guardada de la que este ticket es repetido (03 · R5.1), sin contar la que reemplaza.
  findDuplicate(read: DuplicateQuery, except?: string | null): Promise<string | undefined>;
  detail(id: string): Promise<PurchaseDetail | undefined>;
  // La cadena y el total de cada compra (lo que muestran las lecturas, 08 · R3.3).
  summaries(ids: readonly string[]): Promise<Map<string, PurchaseSummary>>;
  hasAny(): Promise<boolean>;
  // Corrige un dato con la versión que se vio (04 · R4) y devuelve el cambio inverso.
  correct(id: string, version: number, change: PurchaseChange): Promise<PurchaseChange>;
  // Borra la compra con la versión que se vio (04 · R5): 404 si no está, 409 si cambió.
  remove(id: string, version: number): Promise<void>;
  // Para las cuentas de analysis (07): el mes de la primera compra, los totales de un tramo de días
  // y los ítems de un tramo de meses.
  firstMonth(): Promise<Month | null>;
  totals(from: LocalDate, to: LocalDate): Promise<PurchaseTotal[]>;
  items(from: Month, to: Month): Promise<PricedItem[]>;
  // Para products (su `PurchaseFacts`, 06 · R4, R5).
  productStats(ids: readonly string[] | null): Promise<ProductStats[]>;
  itemsOfProduct(productId: string): Promise<ProductItem[]>;
  // Para stores (su `PurchaseFacts`, 05 · pantallas 1 y 2).
  storeStats(ids: readonly string[] | null): Promise<StoreStats[]>;
  branchStats(storeId: string): Promise<BranchStats>;
  // Para export (09 · R1): todas las compras con su detalle y su CUIT, y cuántas y cuántos ítems.
  allForExport(): Promise<ExportPurchase[]>;
  exportCounts(): Promise<{ purchaseCount: number; itemCount: number }>;
};

export type DuplicateQuery = Pick<
  ReadPurchase,
  'store' | 'receiptNumber' | 'date' | 'time' | 'totalCents'
>;

export type PurchaseSummary = { storeName: string; totalCents: number };

export type PurchasesDeps = {
  events: Events<PurchaseEvents>;
  stores: Stores;
  products: Products;
  // Al unir dos productos, sus ítems pasan al que queda (06 · R3.4).
  productEvents: Events<ProductEvents>;
  // Al unir dos sucursales, sus compras pasan a la que queda (05 · R2.5).
  storeEvents: Events<StoreEvents>;
  settings: Settings;
};

// Guarda en la transacción del bus: si es repetida, no queda nada escrito.
async function savePurchase(
  deps: PurchasesDeps,
  db: Db,
  clock: Clock,
  input: SaveInput,
  also?: AlsoInSave,
): Promise<SaveResult> {
  try {
    const saved = await deps.events.transaction(db as Kysely<unknown>, async (trx, publish) => {
      const { replaced, ...done } = await writePurchase(trx, input, { ...deps, clock });
      await also?.(trx, done);
      await publish('purchase-saved', {
        purchaseId: done.purchaseId,
        readingId: input.readingId,
      });
      if (replaced !== null) await publish('purchase-deleted', { purchaseId: replaced });
      return done;
    });
    return { saved: true, ...saved };
  } catch (error) {
    if (error instanceof Duplicate) return { saved: false, duplicateOf: error.purchaseId };
    throw error;
  }
}

function createPurchases(deps: PurchasesDeps, db: Db, clock: Clock): Purchases {
  return {
    save: (input, also) => savePurchase(deps, db, clock, input, also),
    async findDuplicate(read, except = null) {
      const { taxId, tradeName } = read.store;
      const storeId = await deps.stores.find(taxId, tradeName);
      if (storeId === null) return undefined;
      // Sin número, hacen falta la fecha y el total.
      if (read.receiptNumber === null && (read.date === null || read.totalCents === null))
        return undefined;
      return findDuplicate(db, {
        storeId,
        except,
        receiptNumber: read.receiptNumber,
        date: read.date as string,
        time: read.time,
        totalCents: read.totalCents as number,
      });
    },
    detail: (id) => loadDetail(db, deps, id),
    summaries: (ids) => summariesOf(db, deps.stores, ids),
    hasAny: async () => (await anyPurchase(db)) !== undefined,
    correct: (id, version, change) =>
      deps.events.transaction(db as Kysely<unknown>, async (trx, publish) => {
        const corrected = await correctPurchase(trx, id, version, change, { ...deps, clock });
        const { undo, ...changed } = corrected;
        await publish('purchase-changed', { purchaseId: id, ...changed });
        return undo;
      }),
    remove: (id, version) =>
      deps.events.transaction(db as Kysely<unknown>, async (trx, publish) => {
        if (!(await dropPurchase(trx, id, deps, version))) throw new Refused(404, 'not-found');
        await publish('purchase-deleted', { purchaseId: id });
      }),
    firstMonth: () => firstMonth(db),
    totals: (from, to) => totalsBetween(db, from, to),
    items: (from, to) => itemsBetween(db, from, to),
    productStats: (ids) => productStats(db, ids),
    itemsOfProduct: (id) => itemsOfProduct(db, id),
    storeStats: (ids) => storeStats(db, ids),
    branchStats: (id) => branchStats(db, id),
    allForExport: () => allForExport(db, deps),
    exportCounts: () => exportCounts(db),
  };
}

// El módulo y su fachada. La fachada se puede pasar a otro módulo antes de registrar; se usa recién
// cuando la plataforma está armada.
export function purchasesModule(deps: PurchasesDeps) {
  let registered: Purchases | undefined;
  const ready = () => registered as Purchases;
  const purchases: Purchases = {
    save: (input, also) => ready().save(input, also),
    findDuplicate: (read, except) => ready().findDuplicate(read, except),
    detail: (id) => ready().detail(id),
    summaries: (ids) => ready().summaries(ids),
    hasAny: () => ready().hasAny(),
    correct: (id, version, change) => ready().correct(id, version, change),
    remove: (id, version) => ready().remove(id, version),
    firstMonth: () => ready().firstMonth(),
    totals: (from, to) => ready().totals(from, to),
    items: (from, to) => ready().items(from, to),
    productStats: (ids) => ready().productStats(ids),
    itemsOfProduct: (id) => ready().itemsOfProduct(id),
    storeStats: (ids) => ready().storeStats(ids),
    branchStats: (id) => ready().branchStats(id),
    allForExport: () => ready().allForExport(),
    exportCounts: () => ready().exportCounts(),
  };
  const module: ServerModule = {
    name: 'purchases',
    schema: purchasesSchema,
    register(platform: Platform) {
      const db = platform.db as Db;
      registered = createPurchases(deps, db, platform.clock);
      deps.productEvents.on('products-merged', async ({ keepId, removeId }, trx) => {
        await moveItems(trx as Db, removeId, keepId);
        return undefined;
      });
      deps.storeEvents.on('branches-merged', async ({ keepId, removeId }, trx) => {
        await moveBranch(trx as Db, removeId, keepId);
        return undefined;
      });
      addRoutes(platform, db, {
        detail: purchases.detail,
        correct: purchases.correct,
        remove: purchases.remove,
        month: (month, today) => monthList(db, deps, month, today),
      });
    },
  };
  return { module, purchases };
}
