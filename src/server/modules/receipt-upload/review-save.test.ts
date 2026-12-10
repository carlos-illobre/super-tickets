// Guardar desde la revisión, dejarlo para después y descartarlo (03 · R4.4–R4.6), del lado del
// servidor: se guarda aunque no cierre, con lo que se ve; sin comercio, fecha, total o algún importe
// no se guarda y se dice qué falta.
import type { PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';

const path = '/api/receipt-upload/receipts';

async function load(upload: UploadServer, transcript = unbalancedTranscript) {
  upload.script.answer({ ok: true, transcript, costMicroUsd: 2100, model: 'claude-haiku-5-5' });
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.id === id && t.state === 'reading')).toBe(false),
  );
  return id;
}

const review = async (upload: UploadServer, id: string) =>
  (await (await upload.json('GET', `${path}/${id}`)).json()) as ReviewResponse;

const saveAs = (upload: UploadServer, id: string, version: number) =>
  upload.json('POST', `${path}/${id}/save`, { version });

async function correct(upload: UploadServer, id: string, change: Partial<ReviewResponse['draft']>) {
  const { draft, version } = await review(upload, id);
  await upload.json('PUT', `${path}/${id}/draft`, { draft: { ...draft, ...change }, version });
  return version + 1;
}

const endings = (upload: UploadServer) =>
  (upload.server.platform.db as Kysely<{ 'receipt_reader.readings': { ending: string } }>)
    .selectFrom('receipt_reader.readings')
    .select('ending')
    .execute();

describe('guardar desde la revisión', () => {
  it('receipt-upload-E18: uno que sigue sin cerrar se guarda marcado «no cierra por», con el aviso y sin la foto', async () => {
    const upload = await uploadServer();
    const id = await load(upload);
    const { version } = await review(upload, id);
    const response = await saveAs(upload, id, version);
    expect(response.status).toBe(200);
    const { purchaseId, notice } = (await response.json()) as {
      purchaseId: string;
      notice: { summary: { notBalancedByCents: number } };
    };
    expect(notice.summary.notBalancedByCents).toBe(125_000);
    const detail = (await (
      await upload.json('GET', `/api/purchases/${purchaseId}`)
    ).json()) as PurchaseDetail;
    expect(detail).toMatchObject({ notBalancedByCents: 125_000, copyCount: 1 });
    expect(await upload.pending()).toEqual([]);
    expect(await upload.server.files.list(0)).toEqual([]);
    expect(await endings(upload)).toEqual([{ ending: 'saved' }]);
    await upload.server.close();
  });

  it('receipt-upload-E19: sin fecha no se guarda y dice que falta; tampoco sin un importe', async () => {
    const upload = await uploadServer();
    const id = await load(upload);
    const { draft } = await review(upload, id);
    const lines = draft.lines.map((line, at) => (at === 0 ? { ...line, amountCents: null } : line));
    const version = await correct(upload, id, { date: null, lines });
    const response = await saveAs(upload, id, version);
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: 'missing', missing: ['date', 'amounts'] });
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review' }]);
    await upload.server.close();
  });

  it('sobre una versión vieja no se guarda: puede no ser lo que Carlos ve', async () => {
    const upload = await uploadServer();
    const id = await load(upload);
    const { version } = await review(upload, id);
    await correct(upload, id, { receiptNumber: '1' });
    expect((await saveAs(upload, id, version)).status).toBe(409);
    await upload.server.close();
  });

  it('uno que no existe no se guarda', async () => {
    const upload = await uploadServer();
    expect((await saveAs(upload, crypto.randomUUID(), 1)).status).toBe(404);
    await upload.server.close();
  });

  it('receipt-upload-E33: si con lo corregido es repetido, no se guarda y queda «Repetido»', async () => {
    const upload = await uploadServer();
    await load(upload, diarcoTranscript);
    // Sin número y con otro total no es repetido: queda para revisar.
    const id = await load(upload, { ...unbalancedTranscript, receiptNumber: null });
    const version = await correct(upload, id, { receiptNumber: '02809-00202637' });
    const response = await saveAs(upload, id, version);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: 'duplicate',
      duplicateOf: expect.any(String),
    });
    // Con lo corregido: la pantalla Repetido muestra el número escrito.
    expect(await upload.pending()).toMatchObject([{ id, state: 'duplicate' }]);
    const shown = await (await upload.json('GET', `${path}/${id}/duplicate`)).json();
    expect(shown).toMatchObject({ read: true, next: { receiptNumber: '02809-00202637' } });
    await upload.server.close();
  });
});

describe('dejarlo para después o descartarlo', () => {
  it('receipt-upload-E20: sin guardar sigue en los tickets en curso, con su foto', async () => {
    const upload = await uploadServer();
    const id = await load(upload);
    await correct(upload, id, { receiptNumber: '1' });
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review' }]);
    expect((await upload.json('GET', `${path}/${id}/parts/1`)).status).toBe(200);
    await upload.server.close();
  });

  it('receipt-upload-E21: «Descartar» lo saca de los tickets en curso sin guardar nada y borra la foto', async () => {
    const upload = await uploadServer();
    const id = await load(upload);
    expect((await upload.discard(id)).status).toBe(204);
    expect(await upload.pending()).toEqual([]);
    expect(await upload.server.files.list(0)).toEqual([]);
    expect(await endings(upload)).toEqual([{ ending: 'discarded' }]);
    await upload.server.close();
  });
});
