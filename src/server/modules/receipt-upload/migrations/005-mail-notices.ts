// Los avisos de los tickets por mail (03 · R3.4; diseño de receipt-upload): además del de guardado,
// el de uno que quedó para revisar, no se pudo leer o es repetido. Esos no tienen compra ni resumen.
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addMailNotices: Migration = {
  async up(db: Kysely<unknown>) {
    for (const kind of ['to-review', 'failed', 'duplicate']) {
      await sql`alter type receipt_upload.notice_kind add value ${sql.lit(kind)}`.execute(db);
    }
    await db.schema
      .withSchema('receipt_upload')
      .alterTable('notices')
      .alterColumn('purchase_id', (col) => col.dropNotNull())
      .alterColumn('summary', (col) => col.dropNotNull())
      .execute();
  },
};
