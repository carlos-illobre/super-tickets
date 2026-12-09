// Las tablas de los productos (diseño de products): uno por código de barras en cualquier comercio, o
// por comercio con lo que lo reconoce, su código interno o su descripción normalizada (06 · R1.1–R1.3).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const createProductsSchema: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('products');
    await schema
      .createTable('products')
      .addColumn('id', 'uuid', (col) => col.primaryKey())
      .addColumn('barcode', 'text', (col) => col.unique())
      // Nulo si tiene código de barras; si no, el comercio donde nació (R1.2).
      .addColumn('store_id', 'uuid')
      .addColumn('name', 'text', (col) => col.notNull())
      .addColumn('unit', 'text', (col) => col.notNull().check(sql`unit in ('unit', 'kg')`))
      .addColumn('search_text', 'text', (col) => col.notNull())
      .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
      .execute();
    await schema.createType('product_key_kind').asEnum(['internal-code', 'description']).execute();
    await schema
      .createTable('product_keys')
      .addColumn('product_id', 'uuid', (col) =>
        col.notNull().references('products.id').onDelete('cascade'),
      )
      .addColumn('store_id', 'uuid', (col) => col.notNull())
      .addColumn('kind', sql`products.product_key_kind`, (col) => col.notNull())
      .addColumn('key', 'text', (col) => col.notNull())
      .addPrimaryKeyConstraint('product_keys_pk', ['store_id', 'kind', 'key'])
      .execute();
  },
};
