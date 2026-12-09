// Las consultas de los tickets en curso y sus partes (diseño de receipt-upload).
import type { Kysely } from 'kysely';
import type { DB, ReceiptUploadState } from './tables.generated.ts';

export type Db = Kysely<DB>;

const tickets = 'receipt_upload.pending_receipts' as const;
const parts = 'receipt_upload.receipt_parts' as const;

export type NewTicket = {
  id: string;
  partCount: number;
  qr: unknown;
  at: Date;
  // La compra guardada de la que es repetido, si lo dijo el QR (03 · R5.2).
  duplicateOf: string | null;
};

export async function insertTicket(db: Db, ticket: NewTicket) {
  await db
    .insertInto(tickets)
    .values({
      id: ticket.id,
      source: 'camera',
      state: 'sending',
      qr: ticket.qr === null ? null : JSON.stringify(ticket.qr),
      duplicate_of: ticket.duplicateOf,
      part_count: ticket.partCount,
      last_part_at: ticket.at,
      created_at: ticket.at,
    })
    .execute();
}

export const findTicket = (db: Db, id: string) =>
  db.selectFrom(tickets).selectAll().where('id', '=', id).executeTakeFirst();

export const ticketsIn = (db: Db, states: readonly ReceiptUploadState[]) =>
  db.selectFrom(tickets).selectAll().where('state', 'in', states).execute();

export const allTickets = (db: Db) =>
  db.selectFrom(tickets).selectAll().orderBy('created_at', 'desc').orderBy('id', 'desc').execute();

export async function setState(
  db: Db,
  id: string,
  state: ReceiptUploadState,
  from: readonly ReceiptUploadState[],
  extra: { lastPartAt?: Date } = {},
): Promise<boolean> {
  const result = await db
    .updateTable(tickets)
    .set((eb) => ({
      state,
      version: eb('version', '+', 1),
      ...(extra.lastPartAt ? { last_part_at: extra.lastPartAt } : {}),
    }))
    .where('id', '=', id)
    .where('state', 'in', from)
    .executeTakeFirst();
  return result.numUpdatedRows > 0n;
}

// Los tickets que siguen mandándose desde `before` o antes ya no se mandan (R1.4).
export async function expireSending(db: Db, before: Date) {
  await db
    .updateTable(tickets)
    .set((eb) => ({ state: 'send-failed', version: eb('version', '+', 1) }))
    .where('state', '=', 'sending')
    .where('last_part_at', '<=', before)
    .execute();
}

export const partsOf = (db: Db, id: string) =>
  db
    .selectFrom(parts)
    .selectAll()
    .where('pending_receipt_id', '=', id)
    .orderBy('position')
    .execute();

export type NewPart = { ticketId: string; position: number; hash: string; bytes: number };

// Una parte nueva o la que reemplaza a la de su lugar; devuelve la huella que tenía.
export async function savePart(db: Db, part: NewPart, at: Date): Promise<string | undefined> {
  return db.transaction().execute(async (trx) => {
    const before = await trx
      .deleteFrom(parts)
      .where('pending_receipt_id', '=', part.ticketId)
      .where('position', '=', part.position)
      .returning('file_hash')
      .executeTakeFirst();
    await trx
      .insertInto(parts)
      .values({
        pending_receipt_id: part.ticketId,
        position: part.position,
        kind: 'image',
        file_hash: part.hash,
        byte_count: part.bytes,
      })
      .execute();
    await trx
      .updateTable(tickets)
      .set({ last_part_at: at })
      .where('id', '=', part.ticketId)
      .execute();
    return before?.file_hash;
  });
}

// Las huellas que siguen siendo de alguna parte.
export async function hashesInUse(db: Db, hashes: readonly string[]): Promise<Set<string>> {
  if (hashes.length === 0) return new Set();
  const rows = await db
    .selectFrom(parts)
    .select('file_hash')
    .where('file_hash', 'in', hashes)
    .execute();
  return new Set(rows.map((row) => row.file_hash));
}

export async function allHashes(db: Db): Promise<Set<string>> {
  const rows = await db.selectFrom(parts).select('file_hash').execute();
  return new Set(rows.map((row) => row.file_hash));
}

export async function deleteTicket(db: Db, id: string) {
  await db.deleteFrom(tickets).where('id', '=', id).execute();
}

export async function startReading(db: Db, id: string) {
  await db
    .updateTable(tickets)
    .set((eb) => ({ read_attempts: eb('read_attempts', '+', 1), steps_done: [] }))
    .where('id', '=', id)
    .execute();
}

export async function addStep(db: Db, id: string, step: string) {
  await db
    .updateTable(tickets)
    .set((eb) => ({ steps_done: eb.fn('array_append', ['steps_done', eb.val(step)]) }))
    .where('id', '=', id)
    .execute();
}

export type ReadEnd = {
  state: 'to-review' | 'failed' | 'duplicate';
  draft: unknown;
  failure: unknown;
  readingId: string | null;
  // De qué compra es repetido (03 · R5.1).
  duplicateOf?: string | null;
};

// Cómo quedó un ticket al terminar de leerse o, después de «Reemplazar», uno ya leído.
export async function finishReading(
  db: Db,
  id: string,
  end: ReadEnd,
  from: ReceiptUploadState = 'reading',
) {
  await db
    .updateTable(tickets)
    .set((eb) => ({
      state: end.state,
      draft: end.draft === null ? null : JSON.stringify(end.draft),
      failure: end.failure === null ? null : JSON.stringify(end.failure),
      reading_id: end.readingId,
      duplicate_of: end.duplicateOf ?? null,
      version: eb('version', '+', 1),
    }))
    .where('id', '=', id)
    .where('state', '=', from)
    .execute();
}

// «Reintentar» una lectura que no terminó (02 · R5.2): vuelve a leerse con las mismas partes.
export async function resumeReading(db: Db, id: string): Promise<boolean> {
  const result = await db
    .updateTable(tickets)
    .set((eb) => ({
      state: 'reading',
      failure: null,
      steps_done: [],
      version: eb('version', '+', 1),
    }))
    .where('id', '=', id)
    .where('state', '=', 'failed')
    .executeTakeFirst();
  return result.numUpdatedRows > 0n;
}

export type Retake = { partCount: number; qr: unknown; at: Date };

// «Sacar otra» (03 · R2.7): el ticket de la cámara que no se pudo leer vuelve a esperar sus partes,
// que reemplazan a las de antes. Devuelve las huellas de las partes que se fueron, o nada si el
// ticket no estaba así.
export function restartSending(db: Db, id: string, retake: Retake) {
  return db.transaction().execute(async (trx) => {
    const updated = await trx
      .updateTable(tickets)
      .set((eb) => ({
        state: 'sending',
        part_count: retake.partCount,
        qr: retake.qr === null ? null : JSON.stringify(retake.qr),
        last_part_at: retake.at,
        steps_done: [],
        failure: null,
        draft: null,
        reading_id: null,
        version: eb('version', '+', 1),
      }))
      .where('id', '=', id)
      .where('state', '=', 'failed')
      .where('source', '=', 'camera')
      .executeTakeFirst();
    if (updated.numUpdatedRows === 0n) return undefined;
    const removed = await trx
      .deleteFrom(parts)
      .where('pending_receipt_id', '=', id)
      .returning('file_hash')
      .execute();
    return removed.map((part) => part.file_hash);
  });
}

// «Completar a mano» (02 · R5.1): uno que no se pudo leer pasa a revisión con lo leído; la falla
// queda, porque es lo que dice que se completa a mano.
export async function completeByHand(db: Db, id: string, draft: unknown): Promise<boolean> {
  const result = await db
    .updateTable(tickets)
    .set((eb) => ({
      state: 'to-review',
      draft: JSON.stringify(draft),
      version: eb('version', '+', 1),
    }))
    .where('id', '=', id)
    .where('state', '=', 'failed')
    .executeTakeFirst();
  return result.numUpdatedRows > 0n;
}
