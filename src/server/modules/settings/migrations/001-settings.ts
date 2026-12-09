// Los ajustes (diseño de settings): una fila por ajuste, con su valor y su versión. La tolerancia
// arranca en $ 100 (08 · R2.1).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const createSettings: Migration = {
  async up(db: Kysely<unknown>) {
    await db.schema
      .withSchema('settings')
      .createTable('settings')
      .addColumn('key', 'text', (col) => col.primaryKey())
      .addColumn('value', 'jsonb', (col) => col.notNull())
      .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
      .execute();
    await sql`insert into settings.settings (key, value) values ('balance-tolerance-cents', '10000')`.execute(
      db,
    );
  },
};
