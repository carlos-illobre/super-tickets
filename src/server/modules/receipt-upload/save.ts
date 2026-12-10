// Al terminar de leer (diseño de receipt-upload, «El camino de un ticket», 4): con el QR aplicado
// (02 · R2.2), si la compra cierra se guarda sola (03 · R2.3) con sus copias chicas, armadas antes de
// abrir la transacción (R6.2: de cada foto o página, o el texto del mail); en esa misma transacción quedan el aviso y el fin del ticket en curso.
// Después se borran sus fotos (R6.1) y la aplicación recibe el aviso. Si es repetida queda
// «Repetido» (R5.1); si no cierra, para revisar.
import { newId } from '@carlos-illobre/server-kit';
import type { ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import {
  receiptUploadTopic,
  type SavedNotice,
} from '@super-tickets/shared/contracts/receipt-upload';
import type { FiscalQr } from '@super-tickets/shared/fiscal-qr';
import { applyQr, checkPurchase } from '@super-tickets/shared/receipt';
import { localDate } from '@super-tickets/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Purchases, ReceiptCopy } from '../purchases/index.ts';
import type { Settings } from '../settings/index.ts';
import type { Stores } from '../stores/index.ts';
import { type Db, deleteTicket, findTicket, partsOf } from './data.ts';
import { insertNotice } from './notices.ts';
import { withoutTaxId } from './rules.ts';

export type SaveDeps = { purchases: Purchases; settings: Settings; stores: Stores };

export type Finished = {
  id: string;
  read: ReadPurchase;
  readingId: string | null;
  // El comercio elegido en la revisión (05 · R1.4).
  storeId?: string | null;
  // La compra repetida que reemplaza, después de «Reemplazar» (R5.4).
  replaces?: string | null;
};

// Cómo quedó: guardado (nada), para revisar o repetido.
export type Settled =
  | undefined
  | { state: 'to-review'; draft: ReadPurchase }
  | { state: 'duplicate'; draft: ReadPurchase; duplicateOf: string };

// Lo leído con el QR del ticket aplicado, y si cierra.
async function checked(platform: Platform, db: Db, deps: SaveDeps, finished: Finished) {
  const ticket = await findTicket(db, finished.id);
  const withQr = applyQr(finished.read, (ticket?.qr ?? null) as FiscalQr | null);
  const name = withQr.store.tradeName;
  const known =
    withQr.store.taxId === null &&
    name !== null &&
    (await deps.stores.findWithoutTaxIdByName(name)) !== null;
  const read = withoutTaxId(withQr, known);
  const { closes } = checkPurchase(read, {
    toleranceCents: deps.settings.balanceToleranceCents(),
    today: localDate(platform.clock.now()),
  });
  return { read, closes, replaces: ticket?.replaces ?? null };
}

// Las copias chicas de lo que llegó (R6.2), en orden: de cada foto o página del PDF, una en WebP; de un
// ticket que vino en el texto de un mail, ese texto. Una foto que ya no está, o que no se puede
// abrir, no tiene copia.
async function copiesOf({ images, files }: Platform, db: Db, id: string): Promise<ReceiptCopy[]> {
  const text = (await findTicket(db, id))?.mail_text ?? null;
  if (text !== null) return [{ kind: 'text', text }];
  const stored = await Promise.all(
    (await partsOf(db, id)).map(async (part) => ({
      kind: part.kind,
      bytes: await files.read(part.file_hash),
    })),
  );
  const opened = await Promise.all(
    stored
      .filter((one): one is { kind: typeof one.kind; bytes: Uint8Array } => one.bytes !== undefined)
      .map((one) => (one.kind === 'pdf' ? images.pdfPages(one.bytes) : [one.bytes])),
  );
  const pages = opened.filter((each) => Array.isArray(each)).flat();
  const copies = await Promise.all(pages.map((page) => images.copy(page)));
  return copies.filter((bytes) => bytes !== 'unreadable').map((bytes) => ({ kind: 'webp', bytes }));
}

export type Saved = { saved: true; notice: SavedNotice } | { saved: false; duplicateOf: string };

// Guarda la compra de un ticket con sus copias chicas, armadas antes de abrir la transacción; en
// ella quedan el aviso «Guardada…» y el fin del ticket en curso. Después se borran sus fotos y la
// aplicación recibe el aviso.
export async function saveTicket(
  platform: Platform,
  deps: SaveDeps,
  removeFiles: (hashes: readonly string[]) => Promise<void>,
  finished: Finished,
): Promise<Saved> {
  const db = platform.db as Db;
  const hashes = (await partsOf(db, finished.id)).map((part) => part.file_hash);
  const copies = await copiesOf(platform, db, finished.id);
  let notice: SavedNotice | undefined;
  const result = await deps.purchases.save(
    {
      read: finished.read,
      readingId: finished.readingId,
      copies,
      storeId: finished.storeId ?? null,
      replaces: finished.replaces ?? null,
    },
    async (trx, { purchaseId, summary }) => {
      notice = { id: newId(platform.clock), kind: 'saved', purchaseId, summary };
      await insertNotice(trx as unknown as Db, notice, platform.clock.now());
      await deleteTicket(trx as unknown as Db, finished.id);
    },
  );
  if (!result.saved) return result;
  await removeFiles(hashes);
  platform.realtime.publish(receiptUploadTopic, { notice });
  return { saved: true, notice: notice as SavedNotice };
}

type RemoveFiles = (hashes: readonly string[]) => Promise<void>;

// Lo leído (o lo que ya estaba leído, al reemplazar): si es repetido de otra compra queda
// «Repetido»; si cierra se guarda solo; si no, queda para revisar.
export async function settle(
  platform: Platform,
  deps: SaveDeps,
  removeFiles: RemoveFiles,
  finished: Finished & { closes: boolean },
): Promise<Settled> {
  const { read, closes } = finished;
  const duplicateOf = await deps.purchases.findDuplicate(read, finished.replaces ?? null);
  if (duplicateOf !== undefined) return { state: 'duplicate', draft: read, duplicateOf };
  if (!closes) return { state: 'to-review', draft: read };
  const result = await saveTicket(platform, deps, removeFiles, finished);
  return result.saved ? undefined : { state: 'duplicate', draft: read, ...result };
}

// Al terminar de leer: con el QR aplicado y el comercio sin CUIT reconocido.
export function createAutoSave(platform: Platform, deps: SaveDeps, removeFiles: RemoveFiles) {
  const db = platform.db as Db;
  return async (finished: Finished): Promise<Settled> => {
    const { read, closes, replaces } = await checked(platform, db, deps, finished);
    return settle(platform, deps, removeFiles, { ...finished, read, closes, replaces });
  };
}
