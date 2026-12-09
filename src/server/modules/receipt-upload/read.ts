// Leer un ticket en segundo plano (diseño de receipt-upload, «El camino de un ticket», 3 y 4): junta
// sus partes del almacén, se las pasa al lector con los pasos que va tildando y, al terminar, lo
// guarda solo si cierra (save.ts) o lo deja para revisar o fallido. Cada ticket sigue solo (R2.2).
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import type { Platform } from '../../platform/modules.ts';
import type { ReadingOutcome, ReceiptReading } from '../receipt-reader/index.ts';
import { addStep, type Db, finishReading, partsOf, startReading } from './data.ts';
import type { Finished } from './save.ts';

export type ReadHooks = {
  changed: (id: string) => Promise<void>;
  // Lo guarda si cierra; si no, devuelve lo que queda para revisar.
  save: (finished: Finished) => Promise<ReadPurchase | undefined>;
};

export function createReadJob(platform: Platform, reading: ReceiptReading, hooks: ReadHooks) {
  const db = platform.db as Db;
  const { changed } = hooks;
  // Lo que cierra se guarda; lo demás queda para revisar o fallido.
  async function settle(id: string, outcome: ReadingOutcome, images: Uint8Array[]) {
    if (outcome.ok) {
      const { purchase: read, readingId } = outcome;
      const toReview = await hooks.save({ id, read, readingId, images });
      if (toReview === undefined) return;
      await finishReading(db, id, {
        state: 'to-review',
        draft: toReview,
        failure: null,
        readingId,
      });
      return;
    }
    await finishReading(db, id, {
      state: 'failed',
      draft: outcome.partial,
      failure: outcome.failure,
      readingId: outcome.readingId,
    });
  }
  return async (id: string) => {
    await startReading(db, id);
    await changed(id);
    const parts = await partsOf(db, id);
    const images = (await Promise.all(
      parts.map((part) => platform.files.read(part.file_hash)),
    )) as Uint8Array[];
    // Los pasos se guardan en orden, uno detrás del otro.
    let steps = Promise.resolve();
    const outcome = await reading.read(
      {
        kind: 'images',
        images: images.map((bytes) => ({ bytes, mediaType: 'image/jpeg' })),
      },
      {
        pendingReceiptId: id,
        onStep: (step) => {
          steps = steps.then(() => addStep(db, id, step)).then(() => changed(id));
        },
      },
    );
    await steps;
    await settle(id, outcome, images);
    await changed(id);
  };
}
