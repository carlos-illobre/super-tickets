// Las tablas de los tickets en curso (diseño de receipt-upload): cada ticket con su estado y sus
// partes, que están en el almacén de archivos por su huella. Los avisos y los mails ya tomados se
// suman con sus entregas.
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

type Schema = Kysely<unknown>['schema'];

async function createPendingReceipts(schema: Schema) {
  await schema.createType('source').asEnum(['camera', 'mail']).execute();
  await schema
    .createType('state')
    .asEnum(['sending', 'reading', 'to-review', 'duplicate', 'failed', 'send-failed'])
    .execute();
  await schema
    .createTable('pending_receipts')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('source', sql`receipt_upload.source`, (col) => col.notNull())
    .addColumn('state', sql`receipt_upload.state`, (col) => col.notNull())
    // Los pasos de la lectura ya tildados (03 · R2.9).
    .addColumn('steps_done', sql`text[]`, (col) => col.notNull().defaultTo(sql`'{}'`))
    // Por qué no se pudo leer (02 · R5): la falla del lector.
    .addColumn('failure', 'jsonb')
    // Lo que dice el QR fiscal, ya interpretado (02 · R2).
    .addColumn('qr', 'jsonb')
    // La compra leída, con lo que Carlos ya corrigió (R4.5).
    .addColumn('draft', 'jsonb')
    .addColumn('reading_id', 'uuid')
    .addColumn('read_attempts', 'integer', (col) => col.notNull().defaultTo(0))
    // Cuántas partes tiene el ticket y cuándo llegó la última (o se reservó): un ticket que sigue
    // mandándose 2 minutos después ya no se manda (R1.4).
    .addColumn('part_count', 'integer', (col) => col.notNull())
    .addColumn('last_part_at', 'timestamptz', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('version', 'integer', (col) => col.notNull().defaultTo(1))
    .execute();
}

async function createParts(schema: Schema) {
  await schema.createType('part_kind').asEnum(['image', 'pdf']).execute();
  await schema
    .createTable('receipt_parts')
    .addColumn('pending_receipt_id', 'uuid', (col) =>
      col.notNull().references('pending_receipts.id').onDelete('cascade'),
    )
    .addColumn('position', 'integer', (col) => col.notNull())
    .addColumn('kind', sql`receipt_upload.part_kind`, (col) => col.notNull())
    // La foto normalizada en el almacén de archivos, por su SHA-256.
    .addColumn('file_hash', 'text', (col) => col.notNull())
    .addColumn('byte_count', 'integer', (col) => col.notNull())
    .addColumn('page_count', 'integer', (col) => col.notNull().defaultTo(1))
    .addPrimaryKeyConstraint('receipt_parts_pk', ['pending_receipt_id', 'position'])
    .execute();
}

export const createReceiptUpload: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('receipt_upload');
    await createPendingReceipts(schema);
    await createParts(schema);
  },
};
