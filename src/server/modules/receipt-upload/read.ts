// Leer un ticket en segundo plano (diseño de receipt-upload, «El camino de un ticket», 3 y 4): junta
// sus partes del almacén (las fotos, o el PDF de un mail) o el texto del mail, se lo pasa al lector
// con los pasos que va tildando y, al terminar, lo guarda solo si cierra (save.ts) o lo deja para
// revisar o fallido. Cada ticket sigue solo (R2.2).

import { newId } from '@carlos-illobre/server-kit';
import type { Platform } from '../../platform/modules.ts';
import type { ReadingOutcome, ReceiptInput, ReceiptReading } from '../receipt-reader/index.ts';
import {
  addStep,
  type Db,
  findTicket,
  finishReading,
  partsOf,
  type ReadEnd,
  startReading,
} from './data.ts';
import { noticeIfMail } from './notices.ts';
import type { Finished, Settled } from './save.ts';

export type ReadHooks = {
  changed: (id: string) => Promise<void>;
  // Lo guarda si cierra; si no, dice si queda para revisar o repetido.
  save: (finished: Finished) => Promise<Settled>;
};

// Lo que se le manda al lector: el texto del mail, el PDF o las fotos, en orden.
async function inputOf(platform: Platform, db: Db, id: string): Promise<ReceiptInput> {
  const text = (await findTicket(db, id))?.mail_text ?? null;
  if (text !== null) return { kind: 'text', text };
  const parts = await partsOf(db, id);
  const files = (await Promise.all(
    parts.map((part) => platform.files.read(part.file_hash)),
  )) as Uint8Array[];
  const [first] = parts;
  if (first?.kind === 'pdf') {
    return { kind: 'pdf', bytes: files[0] as Uint8Array, pageCount: first.page_count };
  }
  return { kind: 'images', images: files.map((bytes) => ({ bytes, mediaType: 'image/jpeg' })) };
}

export function createReadJob(platform: Platform, reading: ReceiptReading, hooks: ReadHooks) {
  const db = platform.db as Db;
  const { changed } = hooks;
  // Lo que cierra se guarda; lo demás queda para revisar, repetido o fallido, y si vino por mail deja
  // su aviso (R3.4).
  async function settle(id: string, outcome: ReadingOutcome) {
    const end = await endOf(id, outcome);
    if (end === undefined) return;
    await finishReading(db, id, end);
    await noticeIfMail(
      db,
      id,
      { id: newId(platform.clock), kind: end.state },
      platform.clock.now(),
    );
  }
  async function endOf(id: string, outcome: ReadingOutcome): Promise<ReadEnd | undefined> {
    if (!outcome.ok) {
      const { partial: draft, failure, readingId } = outcome;
      return { state: 'failed', draft, failure, readingId };
    }
    const { purchase: read, readingId } = outcome;
    const end = await hooks.save({ id, read, readingId });
    return end && { ...end, failure: null, readingId };
  }
  return async (id: string) => {
    await startReading(db, id);
    await changed(id);
    // Los pasos se guardan en orden, uno detrás del otro.
    let steps = Promise.resolve();
    const outcome = await reading.read(await inputOf(platform, db, id), {
      pendingReceiptId: id,
      onStep: (step) => {
        steps = steps.then(() => addStep(db, id, step)).then(() => changed(id));
      },
    });
    await steps;
    await settle(id, outcome);
    await changed(id);
  };
}
