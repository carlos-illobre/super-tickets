// Unir dos productos (06 · R3; E09–E11): los del mismo comercio sin código de barras con los que se
// puede, y unir en una transacción que publica «productos unidos», así purchases pasa los ítems en la
// misma (R3.4). El que queda conserva su nombre y reconoce las claves de los dos. Se controla acá, no
// solo en la pantalla.
import { type Events, Refused } from '@carlos-illobre/server-kit';
import type { MergeResult, ProductList } from '@super-tickets/shared/contracts/products';
import type { Kysely } from 'kysely';
import { absorb, type Db, type ProductRecord, sameStoreWithoutBarcode, shownById } from './data.ts';
import { productOf } from './detail.ts';
import type { ProductEvents } from './events.ts';
import { type ListDeps, listRows } from './list.ts';
import { canMerge, withSearchText } from './rules.ts';

// Con los que se puede unir uno: del mismo comercio, sin código de barras (R3.1); con código de
// barras, ninguno (R3.2).
export async function mergeCandidates(
  deps: ListDeps,
  id: string,
): Promise<ProductList | undefined> {
  const [record] = await shownById(deps.db, [id]);
  if (record === undefined) return undefined;
  if (record.barcode !== null) return { products: [] };
  const records = await sameStoreWithoutBarcode(deps.db, record.store_id as string, id);
  const stats = await deps.facts.productStats(records.map((each) => each.id));
  return { products: await listRows(deps, records, stats) };
}

const mergeable = (record: ProductRecord) => ({ ...record, storeId: record.store_id });

export async function merge(
  deps: ListDeps & { events: Events<ProductEvents> },
  keepId: string,
  removeId: string,
): Promise<MergeResult> {
  await deps.events.transaction(deps.db as Kysely<unknown>, async (trx, publish) => {
    const found = await shownById(trx as Db, [keepId, removeId]);
    const keep = found.find((each) => each.id === keepId);
    const remove = found.find((each) => each.id === removeId);
    if (keep === undefined || remove === undefined) throw new Refused(404, 'not-found');
    if (!canMerge(mergeable(keep), mergeable(remove))) throw new Refused(422, 'not-mergeable');
    await publish('products-merged', { keepId, removeId });
    await absorb(trx as Db, keepId, removeId, withSearchText(keep.search_text, remove.search_text));
  });
  const [kept] = await shownById(deps.db, [keepId]);
  return { product: await productOf(deps, kept as ProductRecord) };
}
