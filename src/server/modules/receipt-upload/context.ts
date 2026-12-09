// Lo que comparten las rutas, la lectura y el arranque de los tickets en curso: la base, el lector,
// la cola de lecturas y las fotos del almacén.
import { receiptUploadTopic } from '@supermercado/shared/contracts/receipt-upload';
import type { CheckOptions } from '@supermercado/shared/receipt';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import {
  allHashes,
  allTickets,
  type Db,
  expireSending,
  findTicket,
  hashesInUse,
  resumeReading,
  setState,
  ticketsIn,
} from './data.ts';
import { unseenNotices } from './notices.ts';
import { createReadQueue, type ReadQueue } from './queue.ts';
import { createReadJob } from './read.ts';
import { onRestart, toPendingReceipt } from './rules.ts';
import { createAutoSave, type SaveDeps } from './save.ts';
import { uploadSettings } from './settings.ts';

// Con qué se controla un ticket para revisar: la tolerancia vigente y hoy.
const checkOptions = (platform: Platform, deps: SaveDeps) => () => ({
  toleranceCents: deps.settings.balanceToleranceCents(),
  today: localDate(platform.clock.now()),
});

// Avisa por el canal en tiempo real cómo quedó un ticket que cambió (ADR-017).
const notifier =
  (platform: Platform, db: Db, options: () => CheckOptions) => async (id: string) => {
    const row = await findTicket(db, id);
    platform.realtime.publish(
      receiptUploadTopic,
      row === undefined ? { removed: id } : { receipt: toPendingReceipt(row, options()) },
    );
  };

export function createUploadContext(platform: Platform, reading: ReceiptReading, deps: SaveDeps) {
  const db = platform.db as Db;
  const { clock, files } = platform;
  const options = checkOptions(platform, deps);
  const changed = notifier(platform, db, options);
  // Borra del almacén las fotos que ya no son de ninguna parte.
  async function removeFiles(hashes: readonly string[]) {
    const used = await hashesInUse(db, hashes);
    for (const hash of new Set(hashes)) if (!used.has(hash)) await files.remove(hash);
  }
  const queue = createReadQueue(
    platform.tasks,
    uploadSettings.parallelReads,
    createReadJob(platform, reading, {
      changed,
      save: createAutoSave(platform, deps, removeFiles),
    }),
  );
  const expire = () => expireOld(db, clock.now());

  return {
    db,
    reading,
    deps,
    // La tolerancia vigente y hoy, para controlar un ticket para revisar.
    checkOptions: options,
    changed,
    expireSending: expire,
    removeFiles,
    ...readings(db, queue, changed),
    pending: () => pendingOf(db, expire, options),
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

// Los tickets en curso, el más nuevo arriba (los que se quedaron mandándose ya no se mandan), y los
// avisos sin ver.
async function pendingOf(db: Db, expire: () => Promise<unknown>, options: () => CheckOptions) {
  await expire();
  const [tickets, notices] = await Promise.all([allTickets(db), unseenNotices(db)]);
  return { receipts: tickets.map((row) => toPendingReceipt(row, options())), notices };
}

// Empezar a leer un ticket que terminó de llegar, o volver a leer uno cuya lectura no terminó.
function readings(db: Db, queue: ReadQueue, changed: (id: string) => Promise<void>) {
  return {
    async startReading(id: string) {
      if (await setState(db, id, 'reading', ['sending'])) queue.add(id);
      await changed(id);
    },
    // «Reintentar» una lectura que no terminó: vuelve a la cola. Falso si el ticket no había fallado.
    async retryReading(id: string) {
      if (!(await resumeReading(db, id))) return false;
      queue.add(id);
      await changed(id);
      return true;
    },
  };
}

// Lo que lleva más que el plazo mandándose ya no se manda.
function expireOld(db: Db, now: Date) {
  return expireSending(db, new Date(now.getTime() - uploadSettings.sendTimeoutMs));
}

async function failUnavailable(db: Db, id: string) {
  await db
    .updateTable('receipt_upload.pending_receipts')
    .set({ state: 'failed', failure: JSON.stringify({ kind: 'unavailable' }) })
    .where('id', '=', id)
    .execute();
}

export type UploadContext = ReturnType<typeof createUploadContext>;
