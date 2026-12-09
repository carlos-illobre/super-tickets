// Al terminar de leer (diseño de receipt-upload, «El camino de un ticket», 4): con el QR aplicado
// (02 · R2.2), si la compra cierra se guarda sola (03 · R2.3) con sus copias chicas, armadas antes de
// abrir la transacción (R6.2); en esa misma transacción quedan el aviso y el fin del ticket en curso.
// Después se borran sus fotos (R6.1) y la aplicación recibe el aviso. Si no cierra, o es repetida,
// queda para revisar.
import { newId } from '@carlos-illobre/server-kit';
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import { type Notice, receiptUploadTopic } from '@supermercado/shared/contracts/receipt-upload';
import type { FiscalQr } from '@supermercado/shared/fiscal-qr';
import { applyQr, checkPurchase } from '@supermercado/shared/receipt';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Purchases } from '../purchases/index.ts';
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
  images: Uint8Array[];
  // El comercio elegido en la revisión (05 · R1.4).
  storeId?: string | null;
};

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
  return { read, closes };
}

async function copiesOf(platform: Platform, images: Uint8Array[]) {
  const copies = await Promise.all(images.map((image) => platform.images.copy(image)));
  return copies.filter((copy): copy is Uint8Array => copy !== 'unreadable');
}

export type Saved = { saved: true; notice: Notice } | { saved: false; duplicateOf: string };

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
  const copies = await copiesOf(platform, finished.images);
  let notice: Notice | undefined;
  const result = await deps.purchases.save(
    {
      read: finished.read,
      readingId: finished.readingId,
      copies,
      storeId: finished.storeId ?? null,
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
  return { saved: true, notice: notice as Notice };
}

// Devuelve lo leído con el QR si queda para revisar, o nada si se guardó.
export function createAutoSave(
  platform: Platform,
  deps: SaveDeps,
  removeFiles: (hashes: readonly string[]) => Promise<void>,
) {
  const db = platform.db as Db;
  return async (finished: Finished): Promise<ReadPurchase | undefined> => {
    const { read, closes } = await checked(platform, db, deps, finished);
    if (!closes) return read;
    const result = await saveTicket(platform, deps, removeFiles, { ...finished, read });
    return result.saved ? undefined : read;
  };
}
