// Lo que comparten las rutas, la lectura y el arranque de los tickets en curso: la base, el lector,
// la cola de lecturas y las fotos del almacén.
import type { Platform } from '../../platform/modules.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import {
  allHashes,
  allTickets,
  type Db,
  expireSending,
  hashesInUse,
  setState,
  ticketsIn,
} from './data.ts';
import { createReadQueue } from './queue.ts';
import { createReadJob } from './read.ts';
import { onRestart, toPendingReceipt } from './rules.ts';
import { uploadSettings } from './settings.ts';

export function createUploadContext(platform: Platform, reading: ReceiptReading) {
  const db = platform.db as Db;
  const { clock, files } = platform;
  // Avisa que cambió un ticket; el canal en tiempo real se engancha acá (ADR-017).
  const changed = () => undefined;
  const queue = createReadQueue(
    platform.tasks,
    uploadSettings.parallelReads,
    createReadJob(platform, reading, changed),
  );
  const expire = () =>
    expireSending(db, new Date(clock.now().getTime() - uploadSettings.sendTimeoutMs));

  return {
    db,
    reading,
    changed,
    expireSending: expire,
    // Borra del almacén las fotos que ya no son de ninguna parte.
    async removeFiles(hashes: readonly string[]) {
      const used = await hashesInUse(db, hashes);
      for (const hash of new Set(hashes)) if (!used.has(hash)) await files.remove(hash);
    },
    async startReading(id: string) {
      if (await setState(db, id, 'reading', ['sending'])) queue.add(id);
      changed();
    },
    // Los tickets en curso, el más nuevo arriba; los que se quedaron mandándose ya no se mandan.
    async pending() {
      await expire();
      return (await allTickets(db)).map(toPendingReceipt);
    },
    // Al arrancar (00 · R1.5): lo que quedó leyéndose se vuelve a leer, lo que quedó mandándose ya no
    // se manda y las fotos que no son de ningún ticket se borran.
    async recover() {
      for (const row of await ticketsIn(db, ['reading'])) {
        if (onRestart(row, uploadSettings.maxReadAttempts) === 'read') queue.add(row.id);
        else await failUnavailable(db, row.id);
      }
      await expireSending(db, clock.now());
      const used = await allHashes(db);
      for (const hash of await files.list(uploadSettings.orphanFileAgeMs)) {
        if (!used.has(hash)) await files.remove(hash);
      }
    },
  };
}

async function failUnavailable(db: Db, id: string) {
  await db
    .updateTable('receipt_upload.pending_receipts')
    .set({ state: 'failed', failure: JSON.stringify({ kind: 'unavailable' }) })
    .where('id', '=', id)
    .execute();
}

export type UploadContext = ReturnType<typeof createUploadContext>;
