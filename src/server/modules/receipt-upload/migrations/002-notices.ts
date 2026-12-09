// Los avisos sin ver (diseño de receipt-upload): el de cada ticket que se guardó solo, con lo que
// dice, hasta que la aplicación lo muestra (03 · R2.3, R2.6). Los de revisar, fallido y repetido se
// suman con los tickets por mail (005).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const createNotices: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('receipt_upload');
    await schema.createType('notice_kind').asEnum(['saved']).execute();
    await schema
      .createTable('notices')
      .addColumn('id', 'uuid', (col) => col.primaryKey())
      .addColumn('kind', sql`receipt_upload.notice_kind`, (col) => col.notNull())
      .addColumn('purchase_id', 'uuid', (col) => col.notNull())
      .addColumn('summary', 'jsonb', (col) => col.notNull())
      .addColumn('created_at', 'timestamptz', (col) => col.notNull())
      .addColumn('seen_at', 'timestamptz')
      .execute();
  },
};
