// Las consultas de las compras (diseño de purchases), siempre en lote. Guardar recibe la transacción
// abierta con el bus de eventos.
import { type Kysely, sql } from 'kysely';
import type { DB } from './tables.generated.ts';

export type Db = Kysely<DB>;

// Un solo candado para guardar compras: dos tickets iguales que terminan de leerse a la vez no se
// guardan dos veces (03 · R5.1).
const saveLock = 4_040_001;
export async function lockSaving(db: Db) {
  await sql`select pg_advisory_xact_lock(${saveLock})`.execute(db);
}

export type DuplicateKey = {
  storeId: string;
  // La compra que se reemplaza no cuenta (03 · R5.4).
  except?: string | null;
  receiptNumber: string | null;
  date: string;
  time: string | null;
  totalCents: number;
};

// El repetido (03 · R5.1): el mismo comercio (su CUIT) y número; sin número, la misma fecha, hora y
// total.
export async function findDuplicate(db: Db, key: DuplicateKey) {
  const row = await db
    .selectFrom('purchases.purchases')
    .select('id')
    .where('store_id', '=', key.storeId)
    .$if((key.except ?? null) !== null, (q) => q.where('id', '!=', key.except as string))
    .$if(key.receiptNumber !== null, (q) => q.where('receipt_number', '=', key.receiptNumber))
    .$if(key.receiptNumber === null, (q) =>
      q
        .where('date', '=', sql<Date>`${key.date}::date`)
        .where('time', 'is not distinct from', key.time)
        .where('total_cents', '=', key.totalCents),
    )
    .executeTakeFirst();
  return row?.id;
}

export type DiscountRow = { name: string | null; amountCents: number };

export type ItemRecord = {
  id: string;
  productId: string;
  description: string | null;
  code: string | null;
  codeKind: 'barcode' | 'internal' | null;
  quantityMilli: number | null;
  unit: 'unit' | 'kg';
  unitPriceCents: number | null;
  amountCents: number;
  mergedLineCount: number;
  discounts: DiscountRow[];
};

export type PurchaseRecord = {
  id: string;
  storeId: string;
  branchId: string | null;
  tradeName: string | null;
  date: string;
  time: string | null;
  receiptNumber: string | null;
  totalCents: number;
  unitCount: number | null;
  linesTotalCents: number;
  discountsTotalCents: number;
  createdAt: Date;
  items: ItemRecord[];
  purchaseDiscounts: DiscountRow[];
  copies: Uint8Array[];
};

const positioned = <T>(rows: T[]) => rows.map((row, index) => ({ ...row, position: index + 1 }));

export async function insertPurchase(db: Db, record: PurchaseRecord) {
  await db
    .insertInto('purchases.purchases')
    .values({
      id: record.id,
      store_id: record.storeId,
      branch_id: record.branchId,
      trade_name: record.tradeName,
      date: record.date,
      time: record.time,
      receipt_number: record.receiptNumber,
      total_cents: record.totalCents,
      unit_count: record.unitCount,
      lines_total_cents: record.linesTotalCents,
      discounts_total_cents: record.discountsTotalCents,
      created_at: record.createdAt,
    })
    .execute();
  await insertItems(db, record.id, record.items);
  const discounts = positioned(record.purchaseDiscounts);
  if (discounts.length > 0)
    await db
      .insertInto('purchases.purchase_discounts')
      .values(
        discounts.map((discount) => ({
          purchase_id: record.id,
          position: discount.position,
          name: discount.name,
          amount_cents: discount.amountCents,
        })),
      )
      .execute();
  if (record.copies.length > 0)
    await db
      .insertInto('purchases.receipt_copies')
      .values(
        record.copies.map((bytes, index) => ({
          purchase_id: record.id,
          position: index + 1,
          kind: 'webp',
          bytes,
        })),
      )
      .execute();
}

async function insertItems(db: Db, purchaseId: string, items: ItemRecord[]) {
  if (items.length === 0) return;
  await db
    .insertInto('purchases.items')
    .values(
      positioned(items).map((item) => ({
        id: item.id,
        purchase_id: purchaseId,
        position: item.position,
        product_id: item.productId,
        description: item.description,
        code: item.code,
        code_kind: item.codeKind,
        quantity_milli: item.quantityMilli,
        unit: item.unit,
        unit_price_cents: item.unitPriceCents,
        amount_cents: item.amountCents,
        merged_line_count: item.mergedLineCount,
      })),
    )
    .execute();
  const discounts = items.flatMap((item) =>
    positioned(item.discounts).map((discount) => ({
      item_id: item.id,
      position: discount.position,
      name: discount.name,
      amount_cents: discount.amountCents,
    })),
  );
  if (discounts.length > 0)
    await db.insertInto('purchases.item_discounts').values(discounts).execute();
}

const purchaseRow = (db: Db, id: string) =>
  db
    .selectFrom('purchases.purchases')
    .select([
      'id',
      'store_id',
      'branch_id',
      'trade_name',
      sql<string>`to_char(date, 'YYYY-MM-DD')`.as('date'),
      'time',
      'receipt_number',
      'total_cents',
      'version',
    ])
    .select((eb) =>
      eb
        .selectFrom('purchases.receipt_copies')
        .select(eb.fn.countAll<number>().as('count'))
        .whereRef('purchase_id', '=', 'purchases.purchases.id')
        .as('copy_count'),
    )
    .where('id', '=', id)
    .executeTakeFirst();

const itemsOf = (db: Db, id: string) =>
  Promise.all([
    db
      .selectFrom('purchases.items')
      .selectAll()
      .where('purchase_id', '=', id)
      .orderBy('position')
      .execute(),
    db
      .selectFrom('purchases.item_discounts')
      .innerJoin('purchases.items', 'purchases.items.id', 'item_id')
      .select(['item_id', 'name', 'purchases.item_discounts.amount_cents'])
      .where('purchase_id', '=', id)
      .orderBy('purchases.item_discounts.position')
      .execute(),
    db
      .selectFrom('purchases.purchase_discounts')
      .select(['name', 'amount_cents'])
      .where('purchase_id', '=', id)
      .orderBy('position')
      .execute(),
  ]);

// La compra con todo lo suyo, para el detalle.
export async function purchaseById(db: Db, id: string) {
  const purchase = await purchaseRow(db, id);
  if (purchase === undefined) return undefined;
  const [items, itemDiscounts, purchaseDiscounts] = await itemsOf(db, id);
  return { purchase, items, itemDiscounts, purchaseDiscounts };
}

export type PurchaseRows = NonNullable<Awaited<ReturnType<typeof purchaseById>>>;

export const copyOf = (db: Db, purchaseId: string, position: number) =>
  db
    .selectFrom('purchases.receipt_copies')
    .select(['kind', 'bytes', 'text'])
    .where('purchase_id', '=', purchaseId)
    .where('position', '=', position)
    .executeTakeFirst();

export const anyPurchase = (db: Db) =>
  db.selectFrom('purchases.purchases').select('id').limit(1).executeTakeFirst();

export const purchasesById = (db: Db, ids: readonly string[]) =>
  db
    .selectFrom('purchases.purchases')
    .select(['id', 'store_id', 'trade_name', 'total_cents'])
    .where('id', 'in', ids)
    .execute();

// Borra una compra con sus renglones, descuentos y copias (03 · R5.4); dice si estaba.
export async function deletePurchase(db: Db, id: string): Promise<boolean> {
  const result = await db.deleteFrom('purchases.purchases').where('id', '=', id).executeTakeFirst();
  return result.numDeletedRows > 0n;
}
