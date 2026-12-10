// Comercios y un comercio (05 · pantallas 1 y 2): los que tienen compras, por nombre, con su marca
// (R1.6), cuántas compras y la última; y uno con su CUIT, sus cadenas (R1.7) y sus sucursales, cada
// una con sus compras, y cuántas no tienen sucursal. Lo de las compras llega por el puerto, en una
// consulta para todos.
import type { StoreDetail, StoreList } from '@super-tickets/shared/contracts/stores';
import { normalizeText } from '@super-tickets/shared/text';
import type { LocalDate } from '@super-tickets/shared/time';
import { type Db, shownBranches, shownStores } from './data.ts';
import type { BranchStats, PurchaseFacts, StoreStats } from './facts.ts';
import { chainOf } from './rules.ts';

export type ListDeps = { db: Db; facts: PurchaseFacts };

const byName = <T extends { name: string }>(rows: T[]) =>
  rows.sort((a, b) => normalizeText(a.name).localeCompare(normalizeText(b.name)));

type Record = Awaited<ReturnType<typeof shownStores>>[number];

const summaryOf = (record: Record) => ({
  name: record.name,
  readName: record.read_name,
  taxId: record.tax_id,
});

export async function storeList(deps: ListDeps, today: LocalDate): Promise<StoreList> {
  const stats = await deps.facts.storeStats(null);
  if (stats.length === 0) return { today, stores: [] };
  const records = await shownStores(
    deps.db,
    stats.map((each) => each.storeId),
  );
  const statsOf = new Map(stats.map((each) => [each.storeId, each]));
  const stores = records.map((record) => {
    const counted = statsOf.get(record.id) as StoreStats;
    return {
      id: record.id,
      name: record.name,
      mark: chainOf(summaryOf(record), null),
      purchaseCount: counted.purchaseCount,
      lastPurchaseDate: counted.lastPurchaseDate,
    };
  });
  return { today, stores: byName(stores) };
}

export async function storeDetail(
  deps: ListDeps,
  id: string,
  today: LocalDate,
): Promise<StoreDetail | undefined> {
  // Uno con compras se ve: sin ellas, no existe (R1.5).
  const [counted] = await deps.facts.storeStats([id]);
  if (counted === undefined) return undefined;
  const [record] = (await shownStores(deps.db, [id])) as [Record];
  const summary = summaryOf(record);
  const chains = new Set(counted.tradeNames.map((name) => chainOf(summary, name).name));
  const { branches, withoutBranchCount } = await deps.facts.branchStats(id);
  const statsOf = new Map(branches.map((each) => [each.branchId, each]));
  // Una sucursal sin compras ya está marcada y no se ve (R2.6).
  const rows = (await shownBranches(deps.db, id))
    .filter((branch) => statsOf.has(branch.id))
    .map((branch) => {
      const each = statsOf.get(branch.id) as BranchStats['branches'][number];
      return {
        ...branch,
        purchaseCount: each.purchaseCount,
        lastPurchaseDate: each.lastPurchaseDate,
      };
    });
  return {
    today,
    store: {
      id,
      name: record.name,
      taxId: record.tax_id,
      mark: chainOf(summary, null),
      chains: byName([...chains].map((name) => ({ name }))).map((each) => each.name),
      version: record.version,
    },
    branches: byName(rows),
    withoutBranchCount,
  };
}
