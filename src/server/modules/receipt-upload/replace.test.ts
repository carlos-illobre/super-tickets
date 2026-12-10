// La pantalla Repetido, «Reemplazar» y «Descartar el nuevo» (03 · pantalla 4, R5.3–R5.5), del lado
// del servidor: la compra guardada y el ticket nuevo lado a lado; al reemplazar, la anterior se borra
// recién cuando la nueva queda guardada.
import type { Transcript } from '@super-tickets/shared/contracts/receipt-reader';
import type { DuplicateResponse } from '@super-tickets/shared/contracts/receipt-upload';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoQrText, diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';

const path = '/api/receipt-upload/receipts';

type Tables = {
  'purchases.purchases': { id: string; total_cents: number };
  'receipt_reader.readings': {
    id: string;
    ending: string;
    purchase_id: string | null;
  };
  'products.products': { id: string; name: string };
};
const db = (upload: UploadServer) => upload.server.platform.db as Kysely<Tables>;
const purchases = (upload: UploadServer) =>
  db(upload).selectFrom('purchases.purchases').select(['id', 'total_cents']).execute();
const endings = (upload: UploadServer) =>
  db(upload).selectFrom('receipt_reader.readings').select(['ending', 'purchase_id']).execute();

const answer = (transcript: Transcript) =>
  ({ ok: true, transcript, costMicroUsd: 2100, model: 'claude-haiku-5-5' }) as const;

const settled = (upload: UploadServer) =>
  vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.state === 'reading')).toBe(false),
  );

// Uno que se lee con esa transcripción hasta que deja de leerse.
async function load(upload: UploadServer, transcript: Transcript = diarcoTranscript) {
  upload.script.answer(answer(transcript));
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await settled(upload);
  return id;
}

// Uno que el QR reconoció como repetido, sin leer.
async function byQr(upload: UploadServer) {
  const id = await upload.reserve(1, diarcoQrText());
  await upload.sendPart(id, 1, await photo(2));
  await vi.waitFor(async () =>
    expect(await upload.pending()).toMatchObject([{ id, state: 'duplicate' }]),
  );
  return id;
}

const duplicate = async (upload: UploadServer, id: string) =>
  (await (await upload.json('GET', `${path}/${id}/duplicate`)).json()) as DuplicateResponse;
const replace = (upload: UploadServer, id: string) => upload.json('POST', `${path}/${id}/replace`);

const diarco = {
  store: 'Diarco Barrio',
  branch: '383 · Av. San Martín 546',
  date: '2026-12-06',
  receiptNumber: '02809-00202637',
  totalCents: 7_708_215,
};

describe('la pantalla Repetido', () => {
  it('receipt-upload-E48: la compra guardada y el ticket nuevo lado a lado', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await load(upload);
    const [saved] = await purchases(upload);
    expect(await duplicate(upload, id)).toEqual({
      id,
      read: true,
      previous: {
        ...diarco,
        purchaseId: saved?.id,
        time: '18:54',
        productCount: 5,
        // stores-R1.6: la marca del comercio de la compra guardada.
        chain: { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: expect.any(Number) },
      },
      next: { ...diarco, time: '18:54' },
    });
    await upload.server.close();
  });

  it('uno reconocido por el QR muestra lo que trae el QR, con el comercio de la compra guardada', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await byQr(upload);
    expect(await duplicate(upload, id)).toMatchObject({
      read: false,
      next: { ...diarco, branch: null, time: null },
    });
    await upload.server.close();
  });

  it('lo leído sin nombre de comercio ni sucursal se muestra por su CUIT', async () => {
    const upload = await uploadServer();
    await load(upload);
    const nameless = {
      ...diarcoTranscript,
      store: { ...diarcoTranscript.store, tradeName: null },
      branch: { number: null, address: null },
    };
    const id = await load(upload, nameless);
    expect(await duplicate(upload, id)).toMatchObject({
      next: { store: '30-60737179-9', branch: null },
    });
    await upload.server.close();
  });

  it('uno reconocido por el QR cuya compra guardada ya no está no dice el comercio', async () => {
    const upload = await uploadServer();
    await load(upload);
    const first = await byQr(upload);
    const second = await upload.reserve(1, diarcoQrText());
    await upload.sendPart(second, 1, await photo(3));
    upload.script.answer(answer(diarcoTranscript));
    await replace(upload, first);
    await settled(upload);
    expect(await duplicate(upload, second)).toMatchObject({
      previous: null,
      next: { store: null },
    });
    await upload.server.close();
  });

  it('uno que no existe o no es repetido no tiene pantalla Repetido', async () => {
    const upload = await uploadServer();
    const id = await load(upload, unbalancedTranscript);
    expect((await upload.json('GET', `${path}/${id}/duplicate`)).status).toBe(409);
    expect((await replace(upload, id)).status).toBe(409);
    expect((await upload.json('GET', `${path}/x/duplicate`)).status).toBe(404);
    await upload.server.close();
  });
});

describe('reemplazar', () => {
  it('receipt-upload-E25: reconocido por el QR, se lee, se guarda solo y recién entonces se borra la anterior', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await byQr(upload);
    upload.script.answer(answer(diarcoTranscript));
    expect((await replace(upload, id)).status).toBe(204);
    await vi.waitFor(async () => expect(await upload.pending()).toEqual([]));
    expect(await purchases(upload)).toHaveLength(1);
    // La lectura de la anterior sigue con su costo.
    expect((await endings(upload)).map((row) => row.ending).sort()).toEqual([
      'purchase-deleted',
      'saved',
    ]);
    await upload.server.close();
  });

  it('receipt-upload-E37: el producto que Carlos renombró sigue con su nombre', async () => {
    const upload = await uploadServer();
    await load(upload);
    await db(upload).updateTable('products.products').set({ name: 'Mi cacao' }).execute();
    const id = await load(upload);
    expect((await replace(upload, id)).status).toBe(204);
    expect(await upload.pending()).toEqual([]);
    const names = await db(upload).selectFrom('products.products').select('name').execute();
    expect(names.every((row) => row.name === 'Mi cacao')).toBe(true);
    await upload.server.close();
  });

  it('ya leído y sin cerrar, queda para revisar y al guardarlo reemplaza la anterior', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await load(upload, unbalancedTranscript);
    // Con el mismo número, el que no cierra también es repetido.
    expect(await upload.pending()).toMatchObject([{ id, state: 'duplicate' }]);
    await replace(upload, id);
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review' }]);
    const { version } = (await (await upload.json('GET', `${path}/${id}`)).json()) as {
      version: number;
    };
    expect((await upload.json('POST', `${path}/${id}/save`, { version })).status).toBe(200);
    expect(await purchases(upload)).toMatchObject([{ total_cents: 7_583_215 }]);
    await upload.server.close();
  });

  it('receipt-upload-E36: si la lectura nueva falla y se descarta, la anterior queda intacta', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await byQr(upload);
    upload.script.answer({ ok: false, failure: { kind: 'timeout' }, costMicroUsd: 0, model: 'm' });
    await replace(upload, id);
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ id, state: 'failed' }]),
    );
    expect((await upload.discard(id)).status).toBe(204);
    expect(await purchases(upload)).toMatchObject([{ total_cents: 7_708_215 }]);
    await upload.server.close();
  });

  it('receipt-upload-E26: «Descartar el nuevo» no guarda nada y borra la foto', async () => {
    const upload = await uploadServer();
    await load(upload);
    const id = await byQr(upload);
    expect((await upload.discard(id)).status).toBe(204);
    expect(await upload.pending()).toEqual([]);
    expect(await purchases(upload)).toHaveLength(1);
    await upload.server.close();
  });

  it('si la compra guardada ya no está, el otro repetido lo es de la nueva', async () => {
    const upload = await uploadServer();
    await load(upload);
    const first = await load(upload);
    const second = await load(upload);
    await replace(upload, first);
    // La anterior se borró: su tarjeta y su pantalla ya no la muestran.
    expect(await upload.pending()).toMatchObject([{ id: second, duplicate: null }]);
    expect(await duplicate(upload, second)).toMatchObject({ previous: null });
    // Al reemplazar, resulta repetido de la que quedó.
    await replace(upload, second);
    const [kept] = await purchases(upload);
    expect(await upload.pending()).toMatchObject([
      { id: second, state: 'duplicate', duplicate: { purchaseId: kept?.id } },
    ]);
    await upload.server.close();
  });
});
