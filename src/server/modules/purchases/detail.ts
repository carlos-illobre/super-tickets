// El detalle de una compra (04 · R3.1): sus filas, con el comercio, la sucursal y el nombre de cada
// producto pedidos a sus fachadas, en lote.
import type { PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { Products } from '../products/index.ts';
import type { Settings } from '../settings/index.ts';
import { chainOf, type StoreSummary, type Stores } from '../stores/index.ts';
import { discountRowsOf, type ItemRows, itemRecordsOf } from './correct-data.ts';
import { type Db, type ItemRecord, itemsOf, purchaseRow, purchasesById } from './data.ts';
import { detailOf } from './rules.ts';

export type Deps = { stores: Stores; products: Products; settings: Settings };

type Row = NonNullable<Awaited<ReturnType<typeof purchaseRow>>>;
type Lookups = {
  stores: Map<string, StoreSummary>;
  branches: Map<string, string>;
  products: Map<string, { name: string }>;
};

// Lo que se pide a las otras fachadas para mostrar esas compras, en lote.
export async function lookupsOf(
  { stores, products }: Deps,
  purchases: readonly Row[],
  items: readonly ItemRecord[],
): Promise<Lookups> {
  const branchIds = purchases.flatMap((purchase) => purchase.branch_id ?? []);
  const [storeSummaries, branches, productSummaries] = await Promise.all([
    stores.summaries([...new Set(purchases.map((purchase) => purchase.store_id))]),
    stores.branchNames([...new Set(branchIds)]),
    products.summaries([...new Set(items.map((item) => item.productId))]),
  ]);
  return { stores: storeSummaries, branches, products: productSummaries };
}

// El detalle de una compra con sus renglones y lo que se pidió afuera.
export function buildDetail(
  purchase: Row,
  rows: ItemRows,
  lookups: Lookups,
  toleranceCents: number,
): PurchaseDetail {
  const store = lookups.stores.get(purchase.store_id) as StoreSummary;
  return detailOf(
    {
      id: purchase.id,
      version: purchase.version,
      storeId: purchase.store_id,
      store: chainOf(store, purchase.trade_name),
      branch:
        purchase.branch_id === null ? null : (lookups.branches.get(purchase.branch_id) as string),
      date: purchase.date,
      time: purchase.time,
      receiptNumber: purchase.receipt_number,
      totalCents: purchase.total_cents,
      items: itemRecordsOf(rows).map(({ id: _, codeKind: __, ...item }) => ({
        ...item,
        productName: lookups.products.get(item.productId)?.name as string,
      })),
      purchaseDiscounts: discountRowsOf(rows),
      copyCount: Number(purchase.copy_count),
    },
    toleranceCents,
  );
}

export async function loadDetail(
  db: Db,
  deps: Deps,
  id: string,
): Promise<PurchaseDetail | undefined> {
  const purchase = await purchaseRow(db, id);
  if (purchase === undefined) return undefined;
  const rows = await itemsOf(db, id);
  const lookups = await lookupsOf(deps, [purchase], itemRecordsOf(rows));
  return buildDetail(purchase, rows, lookups, deps.settings.balanceToleranceCents());
}

// La cadena y el total de cada compra, para mostrarlas en otras pantallas (08 · R3.3).
export async function summariesOf(db: Db, stores: Stores, ids: readonly string[]) {
  if (ids.length === 0) return new Map<string, { storeName: string; totalCents: number }>();
  const rows = await purchasesById(db, ids);
  const storeSummaries = await stores.summaries([...new Set(rows.map((row) => row.store_id))]);
  return new Map(
    rows.map((row) => {
      const store = storeSummaries.get(row.store_id) as Parameters<typeof chainOf>[0];
      return [
        row.id,
        { storeName: chainOf(store, row.trade_name).name, totalCents: row.total_cents },
      ];
    }),
  );
}
