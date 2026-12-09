// Los tickets por mail (ADR-013; diseño de receipt-upload): los mails ya tomados, por su Message-ID,
// para no tomar dos veces el mismo (se borran a los 90 días), y el texto del mail de un ticket que
// vino en el texto (03 · R3.3).
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addMail: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('receipt_upload');
    await schema
      .createTable('mail_seen')
      .addColumn('message_id', 'text', (col) => col.primaryKey())
      .addColumn('received_at', 'timestamptz', (col) => col.notNull())
      .execute();
    await schema.alterTable('pending_receipts').addColumn('mail_text', 'text').execute();
  },
};
