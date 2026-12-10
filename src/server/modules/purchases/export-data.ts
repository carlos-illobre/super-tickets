// Todas las compras para la planilla (09 · R1.2, R1.3): de la más vieja a la más nueva, cada una con
// su detalle (los ítems con lo pagado, el ahorro y «no cierra por» con la tolerancia vigente) y el
// CUIT de su comercio. Todo en lote: las filas de una vez y lo de las otras fachadas en un pedido.
import type { PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import { sql } from 'kysely';
import type { StoreSummary } from '../stores/index.ts';
import type { ItemRows } from './correct-data.ts';
import { itemRecordsOf } from './correct-data.ts';
import { allPurchaseRows, type Db, itemsOf } from './data.ts';
import { buildDetail, type Deps, lookupsOf } from './detail.ts';

export type ExportPurchase = PurchaseDetail & { taxId: string | null };

// Las filas de cada compra, de las de todas.
const rowsOf = ([items, itemDiscounts, discounts]: ItemRows, id: string): ItemRows => [
  items.filter((row) => row.purchase_id === id),
  itemDiscounts.filter((row) => row.purchase_id === id),
  discounts.filter((row) => row.purchase_id === id),
];

export async function allForExport(db: Db, deps: Deps): Promise<ExportPurchase[]> {
  const [purchases, rows] = await Promise.all([allPurchaseRows(db), itemsOf(db)]);
  const lookups = await lookupsOf(deps, purchases, itemRecordsOf(rows));
  const tolerance = deps.settings.balanceToleranceCents();
  return purchases.map((purchase) => ({
    ...buildDetail(purchase, rowsOf(rows, purchase.id), lookups, tolerance),
    taxId: (lookups.stores.get(purchase.store_id) as StoreSummary).taxId,
  }));
}

// Cuántas compras y cuántos ítems hay (09 · R1.6).
export async function exportCounts(db: Db) {
  const count = sql<number>`count(*)::int`.as('count');
  const [purchases, items] = await Promise.all([
    db.selectFrom('purchases.purchases').select(count).executeTakeFirstOrThrow(),
    db.selectFrom('purchases.items').select(count).executeTakeFirstOrThrow(),
  ]);
  return { purchaseCount: purchases.count, itemCount: items.count };
}
