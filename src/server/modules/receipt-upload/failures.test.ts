// Las lecturas que fallan, del lado del servidor (02 · R5; 03 · R2.7): «Reintentar» una lectura que
// no terminó y «Sacar otra» en un ticket de la cámara cuyas fotos no se pudieron leer.
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';
import type { ReaderFailure, ReaderResult } from '../receipt-reader/index.ts';
import type { DB } from './tables.generated.ts';

const read: ReaderResult = {
  ok: true,
  transcript: unbalancedTranscript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
};

const failing = (failure: ReaderFailure): ReaderResult => ({
  ok: false,
  failure,
  costMicroUsd: 0,
  model: 'm',
});

// Un ticket de una foto cuya lectura falla como `failure`.
async function failedTicket(upload: UploadServer, failure: ReaderFailure, seed = 1) {
  upload.script.answer(failing(failure));
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(seed));
  await vi.waitFor(async () =>
    expect(await upload.pending()).toMatchObject([{ id, state: 'failed' }]),
  );
  return id;
}

const hashes = (upload: UploadServer) =>
  (upload.server.platform.db as Kysely<DB>)
    .selectFrom('receipt_upload.receipt_parts')
    .select('file_hash')
    .execute();

const endings = (upload: UploadServer) =>
  (
    upload.server.platform.db as Kysely<{
      'receipt_reader.readings': { ending: string; started_at: Date };
    }>
  )
    .selectFrom('receipt_reader.readings')
    .select('ending')
    .orderBy('started_at')
    .execute();

describe('reintentar una lectura que no terminó (02 · R5.2)', () => {
  it('sin saldo, «Reintentar» la vuelve a leer con la misma foto', async () => {
    const upload = await uploadServer();
    const id = await failedTicket(upload, { kind: 'no-credit' });
    expect(await upload.pending()).toMatchObject([{ failure: 'no-credit', stepsDone: [] }]);
    const [before] = await hashes(upload);
    upload.script.answer(read);
    expect((await upload.retry(id)).status).toBe(204);
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ id, state: 'to-review', failure: null }]),
    );
    expect(await hashes(upload)).toEqual([before]);
    await upload.server.close();
  });

  it('una foto que no se pudo leer no se reintenta: se saca otra o se descarta', async () => {
    const upload = await uploadServer();
    const id = await failedTicket(upload, { kind: 'unreadable', detail: 'blurry' });
    const response = await upload.retry(id);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: 'not-retryable' });
    await upload.server.close();
  });
});

describe('«Sacar otra» (03 · R2.7)', () => {
  it('receipt-upload-E31: las fotos nuevas reemplazan a las de antes y el ticket se lee de nuevo', async () => {
    const upload = await uploadServer();
    const id = await failedTicket(upload, { kind: 'unreadable', detail: 'blurry' });
    const [old] = await hashes(upload);
    expect((await upload.retake(id, 2)).status).toBe(204);
    expect(await upload.pending()).toMatchObject([
      { id, state: 'sending', partCount: 2, failure: null, stepsDone: [] },
    ]);
    expect(await hashes(upload)).toEqual([]);
    expect(await upload.server.files.read(old?.file_hash as string)).toBeUndefined();
    upload.script.answer(read);
    await upload.sendPart(id, 1, await photo(5));
    await upload.sendPart(id, 2, await photo(6));
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ id, state: 'to-review' }]),
    );
    // La lectura de las fotos viejas queda descartada; la nueva, para revisar.
    expect(await endings(upload)).toEqual([{ ending: 'discarded' }, { ending: 'pending-review' }]);
    await upload.server.close();
  });

  it('solo en un ticket que no se pudo leer; uno que no existe es 404', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(1);
    const response = await upload.retake(id, 1);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ error: 'not-failed' });
    expect((await upload.retake('0190a0b0-0000-7000-8000-000000000009', 1)).status).toBe(404);
    expect((await upload.retake('no-es-un-id', 1)).status).toBe(404);
    await upload.server.close();
  });

  it('el QR de las fotos nuevas se guarda; uno que falló sin lectura registrada también se reemplaza', async () => {
    const upload = await uploadServer();
    const id = await failedTicket(upload, { kind: 'unreadable', detail: 'cut' });
    const db = upload.server.platform.db as Kysely<DB>;
    // Como uno que se dio por fallido al arrancar, después de tres envíos (00 · R1.5).
    await db
      .updateTable('receipt_upload.pending_receipts')
      .set({ reading_id: null })
      .where('id', '=', id)
      .execute();
    const data = { ver: 1, fecha: '2026-12-06', cuit: 30607371799, ptoVta: 2809, tipoCmp: 6 };
    const p = Buffer.from(JSON.stringify({ ...data, nroCmp: 202637, importe: 77082.15 }));
    const qrText = `https://www.afip.gob.ar/fe/qr/?p=${p.toString('base64')}`;
    expect((await upload.retake(id, 1, qrText)).status).toBe(204);
    const row = await db
      .selectFrom('receipt_upload.pending_receipts')
      .select('qr')
      .where('id', '=', id)
      .executeTakeFirst();
    expect(row?.qr).toMatchObject({ totalCents: 7708215 });
    expect(await endings(upload)).toEqual([{ ending: 'failed' }]);
    await upload.server.close();
  });
});
