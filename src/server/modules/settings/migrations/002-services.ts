// Los servicios guardados desde Configuración (08 · R7; ADR-018): una fila por dato, sellado con la
// clave maestra del servidor. Sin fila, vale la variable del .env.
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export const createServices: Migration = {
  async up(db: Kysely<unknown>) {
    await db.schema
      .withSchema('settings')
      .createTable('services')
      .addColumn('name', 'text', (col) => col.primaryKey())
      .addColumn('sealed', 'bytea', (col) => col.notNull())
      .addColumn('updated_at', 'timestamptz', (col) => col.notNull())
      .execute();
  },
};
