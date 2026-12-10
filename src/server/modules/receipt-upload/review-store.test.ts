// El comercio de un ticket sin CUIT en la revisión (03 · R4.3, E22; 05 · R1.4, E06): se elige de la
// lista o se crea uno nuevo, sin CUIT, con el nombre que se escriba; se crea al guardar.
import type { Transcript } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';

const path = '/api/receipt-upload/receipts';
const almacen: Transcript = {
  ...diarcoTranscript,
  store: { tradeName: 'ALMACEN DON JOSE', taxId: null },
};

type Tables = {
  'stores.stores': { id: string; name: string; tax_id: string | null };
  'purchases.purchases': { id: string; store_id: string };
};
const db = (upload: UploadServer) => upload.server.platform.db as Kysely<Tables>;
const stores = (upload: UploadServer) =>
  db(upload).selectFrom('stores.stores').select(['id', 'name', 'tax_id']).orderBy('name').execute();

async function load(upload: UploadServer, transcript: Transcript) {
  upload.script.answer({ ok: true, transcript, costMicroUsd: 2100, model: 'claude-haiku-5-5' });
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.state === 'reading')).toBe(false),
  );
  return id;
}

// Diarco ya guardado y el almacén sin CUIT para revisar.
async function setup() {
  const upload = await uploadServer();
  await load(upload, diarcoTranscript);
  const id = await load(upload, almacen);
  return { upload, id };
}

// Corrige el comercio y guarda.
async function saveWith(
  upload: UploadServer,
  id: string,
  change: Partial<ReviewResponse['draft']>,
) {
  const { draft, version } = (await (
    await upload.json('GET', `${path}/${id}`)
  ).json()) as ReviewResponse;
  const flags = draft.flags.filter((flag) => !flag.field.startsWith('store'));
  await upload.json('PUT', `${path}/${id}/draft`, {
    draft: { ...draft, ...change, flags },
    version,
  });
  return upload.json('POST', `${path}/${id}/save`, { version: version + 1 });
}

const storeOf = async (upload: UploadServer, purchaseId: string) =>
  (
    await db(upload)
      .selectFrom('purchases.purchases')
      .select('store_id')
      .where('id', '=', purchaseId)
      .executeTakeFirstOrThrow()
  ).store_id;

describe('el comercio de un ticket sin CUIT', () => {
  it('receipt-upload-E22: la lista para elegir trae todos los comercios, por nombre, con su CUIT', async () => {
    const { upload } = await setup();
    const response = await upload.json('GET', '/api/stores/choices');
    expect(await response.json()).toEqual({
      stores: [{ id: expect.any(String), name: 'Diarco Barrio', taxId: '30607371799' }],
    });
    await upload.server.close();
  });

  it('stores-E06: elegido de la lista, la compra va a ese comercio', async () => {
    const { upload, id } = await setup();
    const [diarco] = await stores(upload);
    const response = await saveWith(upload, id, {
      storeId: diarco?.id as string,
      store: { tradeName: 'Diarco Barrio', taxId: '30607371799' },
      // Otro comprobante: con el mismo número sería el repetido de la que ya está.
      receiptNumber: '0001-1',
    });
    const { purchaseId } = (await response.json()) as { purchaseId: string };
    expect(await storeOf(upload, purchaseId)).toBe(diarco?.id);
    expect(await stores(upload)).toHaveLength(1);
    await upload.server.close();
  });

  it('stores-E06: uno nuevo se crea sin CUIT, con el nombre escrito, al guardar', async () => {
    const { upload, id } = await setup();
    const response = await saveWith(upload, id, {
      storeId: null,
      store: { tradeName: 'Almacén Don José', taxId: null },
    });
    expect(response.status).toBe(200);
    expect((await stores(upload)).map(({ name, tax_id }) => [name, tax_id])).toEqual([
      ['Almacén Don José', null],
      ['Diarco Barrio', '30607371799'],
    ]);
    await upload.server.close();
  });

  it('si el elegido ya no existe, se busca o se crea por el nombre', async () => {
    const { upload, id } = await setup();
    const response = await saveWith(upload, id, {
      storeId: crypto.randomUUID(),
      store: { tradeName: 'Almacén Don José', taxId: null },
    });
    expect(response.status).toBe(200);
    expect(await stores(upload)).toHaveLength(2);
    await upload.server.close();
  });
});
