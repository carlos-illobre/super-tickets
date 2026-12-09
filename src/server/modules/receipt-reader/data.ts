// Las consultas de las lecturas (diseño de receipt-reader).
import type { Kysely } from 'kysely';
import type {
  DB,
  ReceiptReaderEnding,
  ReceiptReaderOutcome,
  ReceiptReaderReader,
} from './tables.generated.ts';

export type NewReading = {
  id: string;
  startedAt: Date;
  reader: ReceiptReaderReader;
  model: string;
  imageCount: number;
  durationMs: number;
  costMicroUsd: number;
  outcome: ReceiptReaderOutcome;
  ending: ReceiptReaderEnding;
  pendingReceiptId: string | null;
  // La compra leída, sin la foto, para la comparación de la versión 2.
  result: unknown;
};

export async function saveReading(db: Kysely<DB>, reading: NewReading) {
  await db
    .insertInto('receipt_reader.readings')
    .values({
      id: reading.id,
      started_at: reading.startedAt,
      reader: reading.reader,
      model: reading.model,
      image_count: reading.imageCount,
      duration_ms: reading.durationMs,
      cost_usd_micros: reading.costMicroUsd,
      outcome: reading.outcome,
      ending: reading.ending,
      pending_receipt_id: reading.pendingReceiptId,
      result: reading.result === null ? null : JSON.stringify(reading.result),
    })
    .execute();
}

// Las lecturas de una compra que se borró (03 · R5.4; 08 · R3.2).
export async function endPurchaseReadings(db: Kysely<DB>, purchaseId: string) {
  await db
    .updateTable('receipt_reader.readings')
    .set({ ending: 'purchase-deleted' })
    .where('purchase_id', '=', purchaseId)
    .execute();
}

export async function updateEnding(
  db: Kysely<DB>,
  id: string,
  ending: ReceiptReaderEnding,
  purchaseId: string | null,
) {
  await db
    .updateTable('receipt_reader.readings')
    .set({ ending, purchase_id: purchaseId })
    .where('id', '=', id)
    .execute();
}
