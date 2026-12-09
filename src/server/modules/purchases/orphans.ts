// Lo que se queda sin compras deja de existir (modules/README, «Lo que queda sin compras»): al
// corregir, reemplazar o borrar una compra, los productos, el comercio y la sucursal que ninguna otra
// compra usa se marcan y la tarea del minuto los borra (04 · R4.6; 05 · R1.5, R2.6; 06 · R1.7). Solo
// «Deshacer», que trae sus ids, les saca la marca; si ya se borraron, la compra cambió (409).
import { Refused } from '@carlos-illobre/server-kit';
import type { Kysely, Transaction } from 'kysely';
import type { Products } from '../products/index.ts';
import type { Stores } from '../stores/index.ts';
import type { Editable } from './correct-data.ts';
import type { Db } from './data.ts';

export type OrphanDeps = { products: Products; stores: Stores };

type Uses = { productIds: string[]; storeIds: string[]; branchIds: string[] };

const usesOf = (state: Pick<Editable, 'storeId' | 'branchId' | 'items'>): Uses => ({
  productIds: [...new Set(state.items.map((item) => item.productId))],
  storeIds: [state.storeId],
  branchIds: state.branchId === null ? [] : [state.branchId],
});

const without = (uses: Uses, other: Uses): Uses => ({
  productIds: uses.productIds.filter((id) => !other.productIds.includes(id)),
  storeIds: uses.storeIds.filter((id) => !other.storeIds.includes(id)),
  branchIds: uses.branchIds.filter((id) => !other.branchIds.includes(id)),
});

type Ids = { id: string | null }[];

const usedOf = async (ids: string[], query: (ids: string[]) => Promise<Ids>) =>
  new Set(ids.length === 0 ? [] : (await query(ids)).map((row) => row.id));

// De esos, los que todavía usa alguna compra.
const stillUsed = async (db: Db, { productIds, storeIds, branchIds }: Uses) => ({
  products: await usedOf(productIds, (ids) =>
    db
      .selectFrom('purchases.items')
      .select('product_id as id')
      .where('product_id', 'in', ids)
      .execute(),
  ),
  stores: await usedOf(storeIds, (ids) =>
    db
      .selectFrom('purchases.purchases')
      .select('store_id as id')
      .where('store_id', 'in', ids)
      .execute(),
  ),
  branches: await usedOf(branchIds, (ids) =>
    db
      .selectFrom('purchases.purchases')
      .select('branch_id as id')
      .where('branch_id', 'in', ids)
      .execute(),
  ),
});

// Marca lo que tenía `before` y ninguna compra usa ya.
export async function markLeftovers(
  trx: Transaction<unknown>,
  before: Pick<Editable, 'storeId' | 'branchId' | 'items'>,
  after: Pick<Editable, 'storeId' | 'branchId' | 'items'> | null,
  { products, stores }: OrphanDeps,
) {
  const db = trx as unknown as Db;
  const empty = { storeId: '', branchId: null, items: [] };
  const candidates = without(usesOf(before), usesOf(after ?? empty));
  const used = await stillUsed(db, candidates);
  await products.markOrphaned(
    candidates.productIds.filter((id) => !used.products.has(id)),
    trx as Kysely<unknown>,
  );
  await stores.markOrphaned(
    {
      storeIds: candidates.storeIds.filter((id) => !used.stores.has(id)),
      branchIds: candidates.branchIds.filter((id) => !used.branches.has(id)),
    },
    trx,
  );
}

// Lo que la compra usa ahora y antes no: si estaba marcado, deja de estarlo («Deshacer»).
export async function reclaimUsed(
  trx: Transaction<unknown>,
  before: Editable,
  after: Editable,
  { products, stores }: OrphanDeps,
) {
  const added = without(usesOf(after), usesOf(before));
  const back =
    (await products.reclaim(added.productIds, trx)) &&
    (await stores.reclaim({ storeIds: added.storeIds, branchIds: added.branchIds }, trx));
  if (!back) throw new Refused(409, 'stale');
}
