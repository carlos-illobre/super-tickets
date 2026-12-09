// Las tablas de los comercios (diseño de stores): un comercio por CUIT (o, sin CUIT, por su nombre
// normalizado, 05 · R1.4), con el nombre que se muestra y el de la cadena que lo creó (R1.7); sus
// sucursales y lo que reconoce a cada una, su número o su dirección normalizados (R2.2).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

type Schema = Kysely<unknown>['schema'];

async function createStores(schema: Schema) {
  await schema
    .createTable('stores')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('tax_id', 'text', (col) => col.unique())
    .addColumn('name', 'text', (col) => col.notNull())
    // La cadena impresa en el ticket que creó el comercio: sus compras muestran `name`.
    .addColumn('read_name', 'text', (col) => col.notNull())
    .addColumn('name_key', 'text', (col) => col.notNull())
    .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
    .execute();
  await schema
    .createIndex('stores_without_tax_id')
    .on('stores')
    .column('name_key')
    .unique()
    .where(sql.ref('tax_id'), 'is', null)
    .execute();
}

async function createBranches(schema: Schema) {
  await schema
    .createTable('branches')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('store_id', 'uuid', (col) =>
      col.notNull().references('stores.id').onDelete('cascade'),
    )
    .addColumn('name', 'text', (col) => col.notNull())
    .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
    .execute();
  await schema.createType('branch_key_kind').asEnum(['number', 'address']).execute();
  await schema
    .createTable('branch_keys')
    .addColumn('branch_id', 'uuid', (col) =>
      col.notNull().references('branches.id').onDelete('cascade'),
    )
    .addColumn('store_id', 'uuid', (col) => col.notNull())
    .addColumn('kind', sql`stores.branch_key_kind`, (col) => col.notNull())
    .addColumn('key', 'text', (col) => col.notNull())
    .addPrimaryKeyConstraint('branch_keys_pk', ['store_id', 'kind', 'key'])
    .execute();
}

export const createStoresSchema: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('stores');
    await createStores(schema);
    await createBranches(schema);
  },
};
