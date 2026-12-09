// El detalle de una compra (04 · R3.1): sus filas, con el comercio, la sucursal y el nombre de cada
// producto pedidos a sus fachadas, en lote.
import type { PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import type { Products } from '../products/index.ts';
import type { Settings } from '../settings/index.ts';
import { chainOf, type Stores } from '../stores/index.ts';
import { type Db, purchaseById, purchasesById } from './data.ts';
import { detailOf } from './rules.ts';

type Deps = { stores: Stores; products: Products; settings: Settings };

export async function loadDetail(
  db: Db,
  { stores, products, settings }: Deps,
  id: string,
): Promise<PurchaseDetail | undefined> {
  const rows = await purchaseById(db, id);
  if (rows === undefined) return undefined;
  const { purchase, items, itemDiscounts, purchaseDiscounts } = rows;
  const branchIds = purchase.branch_id === null ? [] : [purchase.branch_id];
  const [storeSummaries, branchNames, productSummaries] = await Promise.all([
    stores.summaries([purchase.store_id]),
    stores.branchNames(branchIds),
    products.summaries([...new Set(items.map((item) => item.product_id))]),
  ]);
  const store = storeSummaries.get(purchase.store_id) as Parameters<typeof chainOf>[0];
  return detailOf(
    {
      id: purchase.id,
      version: purchase.version,
      storeId: purchase.store_id,
      store: chainOf(store, purchase.trade_name),
      branch: purchase.branch_id === null ? null : (branchNames.get(purchase.branch_id) as string),
      date: purchase.date,
      time: purchase.time,
      receiptNumber: purchase.receipt_number,
      totalCents: purchase.total_cents,
      items: items.map((item) => ({
        productId: item.product_id,
        productName: productSummaries.get(item.product_id)?.name as string,
        description: item.description,
        code: item.code,
        quantityMilli: item.quantity_milli,
        unit: item.unit as 'unit' | 'kg',
        unitPriceCents: item.unit_price_cents,
        amountCents: item.amount_cents,
        mergedLineCount: item.merged_line_count,
        discounts: itemDiscounts
          .filter((discount) => discount.item_id === item.id)
          .map((discount) => ({ name: discount.name, amountCents: discount.amount_cents })),
      })),
      purchaseDiscounts: purchaseDiscounts.map((discount) => ({
        name: discount.name,
        amountCents: discount.amount_cents,
      })),
      copyCount: Number(purchase.copy_count),
    },
    settings.balanceToleranceCents(),
  );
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
