// Leer un ticket en segundo plano (diseño de receipt-upload, «El camino de un ticket», 3 y 4): junta
// sus partes del almacén, se las pasa al lector con los pasos que va tildando y deja el ticket para
// revisar o fallido. Cada ticket sigue solo (R2.2). Guardar solo lo que cierra llega con E4.
import type { Platform } from '../../platform/modules.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import { addStep, type Db, finishReading, partsOf, startReading } from './data.ts';

export function createReadJob(
  platform: Platform,
  reading: ReceiptReading,
  onChange: (id: string) => Promise<void>,
) {
  const db = platform.db as Db;
  return async (id: string) => {
    await startReading(db, id);
    await onChange(id);
    const parts = await partsOf(db, id);
    const images = await Promise.all(parts.map((part) => platform.files.read(part.file_hash)));
    // Los pasos se guardan en orden, uno detrás del otro.
    let steps = Promise.resolve();
    const outcome = await reading.read(
      {
        kind: 'images',
        images: images.map((bytes) => ({ bytes: bytes as Uint8Array, mediaType: 'image/jpeg' })),
      },
      {
        pendingReceiptId: id,
        onStep: (step) => {
          steps = steps.then(() => addStep(db, id, step)).then(() => onChange(id));
        },
      },
    );
    await steps;
    await finishReading(db, id, {
      state: outcome.ok ? 'to-review' : 'failed',
      draft: outcome.ok ? outcome.purchase : outcome.partial,
      failure: outcome.ok ? null : outcome.failure,
      readingId: outcome.readingId,
    });
    await onChange(id);
  };
}
