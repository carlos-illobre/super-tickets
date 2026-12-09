// Los repetidos (diseño de receipt-upload; 03 · R5): de qué compra guardada es repetido un ticket y
// qué compra reemplaza al guardarse, después de «Reemplazar».
import type { Kysely } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addDuplicates: Migration = {
  async up(db: Kysely<unknown>) {
    await db.schema
      .withSchema('receipt_upload')
      .alterTable('pending_receipts')
      .addColumn('duplicate_of', 'uuid')
      .addColumn('replaces', 'uuid')
      .execute();
  },
};
