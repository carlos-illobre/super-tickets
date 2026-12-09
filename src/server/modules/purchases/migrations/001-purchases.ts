// Las tablas de las compras (diseño de purchases): la compra con su comercio, su sucursal y la
// cadena impresa (05 · R1.7), sus ítems con su producto y sus descuentos, los descuentos sobre la
// compra entera y las copias chicas del ticket (03 · R6). Las marcas no se guardan: se calculan al
// leer con la tolerancia vigente (04 · R1.4).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

type Schema = Kysely<unknown>['schema'];

async function createPurchases(schema: Schema) {
  await schema
    .createTable('purchases')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('store_id', 'uuid', (col) => col.notNull())
    .addColumn('branch_id', 'uuid')
    .addColumn('trade_name', 'text')
    .addColumn('date', 'date', (col) => col.notNull())
    .addColumn('time', 'text')
    .addColumn('receipt_number', 'text')
    .addColumn('total_cents', 'integer', (col) => col.notNull())
    .addColumn('unit_count', 'integer')
    // Las sumas pueden pasar el tope de un entero: van como bigint.
    .addColumn('lines_total_cents', 'bigint', (col) => col.notNull())
    .addColumn('discounts_total_cents', 'bigint', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
    .execute();
  await schema.createIndex('purchases_by_date').on('purchases').columns(['date', 'time']).execute();
  await schema
    .createIndex('purchases_by_receipt')
    .on('purchases')
    .columns(['store_id', 'receipt_number'])
    .execute();
}

async function createItems(schema: Schema) {
  await schema
    .createTable('items')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('purchase_id', 'uuid', (col) =>
      col.notNull().references('purchases.id').onDelete('cascade'),
    )
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('product_id', 'uuid', (col) => col.notNull())
    .addColumn('description', 'text')
    .addColumn('code', 'text')
    .addColumn('code_kind', 'text', (col) => col.check(sql`code_kind in ('barcode', 'internal')`))
    .addColumn('quantity_milli', 'integer')
    .addColumn('unit', 'text', (col) => col.notNull().check(sql`unit in ('unit', 'kg')`))
    .addColumn('unit_price_cents', 'integer')
    .addColumn('amount_cents', 'integer', (col) => col.notNull())
    .addColumn('merged_line_count', 'integer', (col) => col.notNull().defaultTo(1))
    .execute();
  await schema
    .createIndex('items_by_purchase')
    .on('items')
    .columns(['purchase_id', 'position'])
    .execute();
  await schema.createIndex('items_by_product').on('items').column('product_id').execute();
}

async function createDiscountsAndCopies(schema: Schema) {
  await schema
    .createTable('item_discounts')
    .addColumn('item_id', 'uuid', (col) => col.notNull().references('items.id').onDelete('cascade'))
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('name', 'text')
    .addColumn('amount_cents', 'integer', (col) => col.notNull())
    .addPrimaryKeyConstraint('item_discounts_pk', ['item_id', 'position'])
    .execute();
  await schema
    .createTable('purchase_discounts')
    .addColumn('purchase_id', 'uuid', (col) =>
      col.notNull().references('purchases.id').onDelete('cascade'),
    )
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('name', 'text')
    .addColumn('amount_cents', 'integer', (col) => col.notNull())
    .addPrimaryKeyConstraint('purchase_discounts_pk', ['purchase_id', 'position'])
    .execute();
  // La copia chica de cada foto (WebP en grises) o, de un mail con texto, el texto (03 · R6.2).
  await schema
    .createTable('receipt_copies')
    .addColumn('purchase_id', 'uuid', (col) =>
      col.notNull().references('purchases.id').onDelete('cascade'),
    )
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('kind', 'text', (col) => col.notNull().check(sql`kind in ('webp', 'text')`))
    .addColumn('bytes', 'bytea')
    .addColumn('text', 'text')
    .addPrimaryKeyConstraint('receipt_copies_pk', ['purchase_id', 'position'])
    .execute();
}

export const createPurchasesSchema: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('purchases');
    await createPurchases(schema);
    await createItems(schema);
    await createDiscountsAndCopies(schema);
  },
};
