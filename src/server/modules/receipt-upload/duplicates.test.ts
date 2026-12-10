// Reconocer el repetido (03 · R5.1, R5.2): con el QR, antes de leerlo y sin pagar la lectura; si no,
// después de leerlo. El ticket queda «Repetido», con la compra guardada en su tarjeta.
import type { ReadPurchase, Transcript } from '@super-tickets/shared/contracts/receipt-reader';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoQrText, diarcoTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';
import { type SaveDeps, settle } from './save.ts';

const path = '/api/receipt-upload/receipts';
const previous = { store: 'Diarco Barrio', date: '2026-12-06', totalCents: 7_708_215 };

// Uno que se lee con esa transcripción hasta que deja de leerse.
async function load(upload: UploadServer, transcript: Transcript = diarcoTranscript) {
  upload.script.answer({ ok: true, transcript, costMicroUsd: 2100, model: 'claude-haiku-5-5' });
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.state === 'reading')).toBe(false),
  );
  return id;
}

// Sin número queda para revisar («sin leer»): se guarda desde la revisión.
async function saveReviewed(upload: UploadServer, id: string) {
  const { version } = (await (await upload.json('GET', `${path}/${id}`)).json()) as {
    version: number;
  };
  expect((await upload.json('POST', `${path}/${id}/save`, { version })).status).toBe(200);
}

const readingCount = async (upload: UploadServer) =>
  (
    await (upload.server.platform.db as Kysely<{ 'receipt_reader.readings': { id: string } }>)
      .selectFrom('receipt_reader.readings')
      .select('id')
      .execute()
  ).length;

describe('reconocer el repetido', () => {
  it('receipt-upload-E24: con el QR legible se reconoce antes de leer y no hay costo de lectura', async () => {
    const upload = await uploadServer();
    await load(upload);
    const response = await upload.json('POST', path, { partCount: 1, qrText: diarcoQrText() });
    const { id, duplicateOf } = (await response.json()) as { id: string; duplicateOf: string };
    expect(duplicateOf).toEqual(expect.any(String));
    // Las partes llegan igual: hacen falta para «Reemplazar».
    await upload.sendPart(id, 1, await photo(2));
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([
        { id, state: 'duplicate', duplicate: { purchaseId: duplicateOf, ...previous } },
      ]),
    );
    expect(await readingCount(upload)).toBe(1);
    await upload.server.close();
  });

  it('un QR de otro ticket no es repetido', async () => {
    const upload = await uploadServer();
    await load(upload);
    const response = await upload.json('POST', path, {
      partCount: 1,
      qrText: diarcoQrText({ nroCmp: 202638 }),
    });
    expect(await response.json()).toMatchObject({ duplicateOf: null });
    await upload.server.close();
  });

  it('receipt-upload-E27: sin número y sin QR, igual en CUIT, fecha, hora y total, es repetido', async () => {
    const upload = await uploadServer();
    const withoutNumber = { ...diarcoTranscript, receiptNumber: null };
    await saveReviewed(upload, await load(upload, withoutNumber));
    const id = await load(upload, withoutNumber);
    expect(await upload.pending()).toMatchObject([{ id, state: 'duplicate', duplicate: previous }]);
    await upload.server.close();
  });

  it('receipt-upload-E28: dos compras del mismo día en la misma sucursal, con otro número, no son repetidas', async () => {
    const upload = await uploadServer();
    await load(upload);
    await load(upload, { ...diarcoTranscript, receiptNumber: '02809-00202638' });
    expect(await upload.pending()).toEqual([]);
    await upload.server.close();
  });

  it('sin número, sin la fecha o el total no se sabe si es repetido: queda para revisar', async () => {
    const upload = await uploadServer();
    await saveReviewed(upload, await load(upload, { ...diarcoTranscript, receiptNumber: null }));
    const id = await load(upload, { ...diarcoTranscript, receiptNumber: null, date: null });
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review', duplicate: null }]);
    await upload.server.close();
  });

  it('sin un comercio guardado con su CUIT o su nombre no es repetido', async () => {
    const upload = await uploadServer();
    await load(upload);
    await load(upload, { ...diarcoTranscript, store: { tradeName: 'ALMACEN', taxId: null } });
    await load(upload, { ...diarcoTranscript, store: { tradeName: null, taxId: null } });
    expect((await upload.pending()).map((ticket) => ticket.state)).toEqual([
      'to-review',
      'to-review',
    ]);
    await upload.server.close();
  });

  it('si otra compra igual se guardó entre la búsqueda y el guardado, también queda repetido', async () => {
    const upload = await uploadServer();
    const deps = {
      purchases: {
        findDuplicate: async () => undefined,
        save: async () => ({ saved: false, duplicateOf: 'p1' }),
      },
    } as unknown as SaveDeps;
    const read = { ...diarcoTranscript } as unknown as ReadPurchase;
    const finished = {
      id: '00000000-0000-7000-8000-000000000001',
      read,
      readingId: null,
      images: [],
      closes: true,
    };
    expect(await settle(upload.server.platform, deps, async () => undefined, finished)).toEqual({
      state: 'duplicate',
      draft: read,
      saved: false,
      duplicateOf: 'p1',
    });
    await upload.server.close();
  });
});
