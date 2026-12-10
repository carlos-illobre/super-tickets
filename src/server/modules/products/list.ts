// La lista de productos y el buscador (06 · R4; pantalla 1): sin nada escrito, los comprados más
// recientemente; con algo escrito, los que tienen esas palabras empezadas. Cada uno con su comercio
// (o «varios comercios»), su último precio y cuántas veces se compró. Una consulta de productos, una
// de las compras y una de los comercios, siempre.
import type { ProductList, ProductRow } from '@super-tickets/shared/contracts/products';
import type { Stores } from '../stores/index.ts';
import { type Db, type ProductRecord, searchProducts, shownById } from './data.ts';
import type { ProductStats, PurchaseFacts } from './facts.ts';
import { byNewest, maxListed, searchWords } from './rules.ts';

export type ListDeps = { db: Db; facts: PurchaseFacts; stores: Stores };

type Listed = { record: ProductRecord; stats: ProductStats };

// El comercio de cada uno: el suyo sin código de barras; con código, el único donde se compró, o
// ninguno si fueron varios (R4.3).
const storeIdOf = ({ record, stats }: Listed) =>
  record.store_id ?? (stats.storeIds.length === 1 ? stats.storeIds[0] : null);

export async function listRows(deps: ListDeps, records: ProductRecord[], stats: ProductStats[]) {
  const byId = new Map(stats.map((each) => [each.productId, each]));
  // Un producto que se ve tiene compras: el que se queda sin ninguna queda marcado y no se ve (R1.7).
  const listed = records
    .map((record) => {
      const found = byId.get(record.id) as ProductStats;
      return { record, stats: found, lastBought: found.lastBought, name: record.name };
    })
    .sort(byNewest)
    .slice(0, maxListed);
  const storeIds = listed.flatMap((each) => storeIdOf(each) ?? []);
  const names = await deps.stores.summaries([...new Set(storeIds)]);
  return listed.map(
    (each): ProductRow => ({
      id: each.record.id,
      name: each.record.name,
      unit: each.record.unit as ProductRow['unit'],
      storeName: names.get(storeIdOf(each) as string)?.name ?? null,
      lastUnitPriceCents: each.stats.lastUnitPriceCents,
      purchaseCount: each.stats.purchaseCount,
      searchText: each.record.search_text,
    }),
  );
}

export async function productList(deps: ListDeps, query: string): Promise<ProductList> {
  const words = searchWords(query);
  if (words.length === 0) {
    const stats = (await deps.facts.productStats(null)).sort(byNewestStats).slice(0, maxListed);
    const records = await shownById(
      deps.db,
      stats.map((each) => each.productId),
    );
    return { products: await listRows(deps, records, stats) };
  }
  const records = await searchProducts(deps.db, words);
  const stats = await deps.facts.productStats(records.map((record) => record.id));
  return { products: await listRows(deps, records, stats) };
}

// Sin buscar, se cortan antes de traer los productos: los marcados sin compras no tienen ítems.
const byNewestStats = (a: ProductStats, b: ProductStats) =>
  b.lastBought.localeCompare(a.lastBought);
