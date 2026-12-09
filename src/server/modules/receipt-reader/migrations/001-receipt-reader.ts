// La tabla de las lecturas (diseño de receipt-reader; 02 · R1.5; 08 · R3): cada vez que un lector lee
// un ticket, con su resultado, su tiempo, su costo y cómo terminó el ticket.
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const createReceiptReader: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('receipt_reader');
    await schema.createType('reader').asEnum(['ai', 'ocr']).execute();
    await schema
      .createType('outcome')
      .asEnum([
        'read',
        'not-a-receipt',
        'unreadable',
        'no-credit',
        'no-key',
        'unavailable',
        'timeout',
        'refused',
        'invalid',
      ])
      .execute();
    await schema
      .createType('ending')
      .asEnum(['pending-review', 'saved', 'failed', 'discarded', 'purchase-deleted'])
      .execute();
    await schema
      .createTable('readings')
      .addColumn('id', 'uuid', (col) => col.primaryKey())
      .addColumn('started_at', 'timestamptz', (col) => col.notNull())
      .addColumn('reader', sql`receipt_reader.reader`, (col) => col.notNull())
      .addColumn('model', 'text', (col) => col.notNull())
      .addColumn('image_count', 'integer', (col) => col.notNull())
      .addColumn('duration_ms', 'integer', (col) => col.notNull())
      .addColumn('cost_usd_micros', 'bigint', (col) => col.notNull())
      .addColumn('outcome', sql`receipt_reader.outcome`, (col) => col.notNull())
      .addColumn('ending', sql`receipt_reader.ending`, (col) => col.notNull())
      .addColumn('purchase_id', 'uuid')
      .addColumn('pending_receipt_id', 'uuid')
      .addColumn('for_comparison', 'boolean', (col) => col.notNull().defaultTo(false))
      .addColumn('result', 'jsonb')
      .execute();
    await schema.createIndex('readings_by_start').on('readings').column('started_at').execute();
  },
};
