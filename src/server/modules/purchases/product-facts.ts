// Lo que `products` lee de las compras por su puerto (diseño de purchases, «La fachada»; arquitectura,
// «Lo que products y stores necesitan de las compras»): cuántas veces se compró cada producto, su
// último precio, sus comercios y su última compra (06 · R4.2, R4.3), y las compras de un producto con
// sus descuentos (R5), y al unir dos, sus ítems pasan al que queda (R3.4).
// Cada uno en una o dos consultas, sin una por fila.
import { sql } from 'kysely';
import type { ProductItem, ProductStats } from '../products/index.ts';
import type { Db } from './data.ts';

// De la más nueva a la más vieja: la fecha, la hora (sin hora, antes) y cuándo se guardó.
const newestFirst = sql`date desc, time desc nulls last, created_at desc`;

// Las de esos productos o, sin ids, las de todos.
export async function productStats(db: Db, ids: readonly string[] | null): Promise<ProductStats[]> {
  if (ids?.length === 0) return [];
  const rows = await db
    .selectFrom('purchases.items')
    .innerJoin('purchases.purchases', 'purchases.purchases.id', 'purchases.items.purchase_id')
    .select([
      'product_id',
      sql<number>`count(distinct purchase_id)::int`.as('purchase_count'),
      sql<string>`max(to_char(date, 'YYYY-MM-DD') || ' ' || coalesce(time::text, '') || ' ' || to_char(created_at, 'YYYY-MM-DD HH24:MI:SS.US'))`.as(
        'last_bought',
      ),
      sql<
        number | null
      >`(array_agg(unit_price_cents order by ${newestFirst}) filter (where unit_price_cents is not null))[1]`.as(
        'last_price',
      ),
      sql<string[]>`array_agg(distinct store_id::text)`.as('store_ids'),
    ])
    .$if(ids !== null, (q) => q.where('product_id', 'in', ids as string[]))
    .groupBy('product_id')
    .execute();
  return rows.map((row) => ({
    productId: row.product_id,
    purchaseCount: row.purchase_count,
    lastBought: row.last_bought,
    lastUnitPriceCents: row.last_price,
    storeIds: row.store_ids,
  }));
}

// Los descuentos de esos ítems, en su orden.
const discountsOf = async (db: Db, ids: string[]) =>
  ids.length === 0
    ? []
    : await db
        .selectFrom('purchases.item_discounts')
        .select(['item_id', 'name', 'amount_cents'])
        .where('item_id', 'in', ids)
        .orderBy('position')
        .execute();

// Los ítems de un producto con su compra y sus descuentos, de la compra más nueva a la más vieja.
export async function itemsOfProduct(db: Db, productId: string): Promise<ProductItem[]> {
  const items = await db
    .selectFrom('purchases.items')
    .innerJoin('purchases.purchases', 'purchases.purchases.id', 'purchases.items.purchase_id')
    .select([
      'purchases.items.id',
      'purchase_id',
      sql<string>`to_char(date, 'YYYY-MM-DD')`.as('date'),
      'time',
      'store_id',
      'trade_name',
      'quantity_milli',
      'unit_price_cents',
      'amount_cents',
    ])
    .where('product_id', '=', productId)
    .orderBy(newestFirst)
    .orderBy('position')
    .execute();
  const discounts = await discountsOf(
    db,
    items.map((item) => item.id),
  );
  return items.map((item) => ({
    purchaseId: item.purchase_id,
    date: item.date,
    time: item.time,
    storeId: item.store_id,
    tradeName: item.trade_name,
    quantityMilli: item.quantity_milli,
    unitPriceCents: item.unit_price_cents,
    amountCents: item.amount_cents,
    discounts: discounts
      .filter((discount) => discount.item_id === item.id)
      .map((discount) => ({ name: discount.name, amountCents: discount.amount_cents })),
  }));
}

// Los ítems de un producto pasan a otro, al unirlos (06 · R3.4; evento `products-merged`).
export async function moveItems(db: Db, fromProductId: string, toProductId: string) {
  await db
    .updateTable('purchases.items')
    .set({ product_id: toProductId })
    .where('product_id', '=', fromProductId)
    .execute();
}
