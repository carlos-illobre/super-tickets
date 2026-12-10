// «Completar a mano» (02 · R5.1; 03 · R4.1, E23), del lado del servidor: uno que no se pudo leer, del
// que se leyó algo, pasa a revisión con lo leído y lo demás vacío y marcado; su tarjeta lo dice.
import type { Transcript } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';

const path = '/api/receipt-upload/receipts';

// Una foto borrosa de la que se leyó el comercio y el total (02 · E23).
const blurred: Transcript = {
  ...diarcoTranscript,
  date: null,
  time: null,
  receiptNumber: null,
  lines: diarcoTranscript.lines.map((line) => ({
    ...line,
    quantity: null,
    unitPrice: null,
    amount: null,
  })),
};

async function failed(upload: UploadServer, transcript: Transcript | null) {
  upload.script.answer(
    transcript === null
      ? { ok: false, failure: { kind: 'timeout' }, costMicroUsd: 0, model: 'm' }
      : { ok: true, transcript, costMicroUsd: 80, model: 'm' },
  );
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await vi.waitFor(async () =>
    expect(await upload.pending()).toMatchObject([{ id, state: 'failed' }]),
  );
  return id;
}

const manual = (upload: UploadServer, id: string) => upload.json('POST', `${path}/${id}/manual`);

describe('completar a mano', () => {
  it('receipt-reader-E23: una foto borrosa de la que se leyó algo ofrece «Completar a mano»', async () => {
    const upload = await uploadServer();
    await failed(upload, blurred);
    expect(await upload.pending()).toMatchObject([{ failure: 'blurry', canComplete: true }]);
    await upload.server.close();
  });

  it('receipt-upload-E23: abre la revisión con lo leído y lo demás vacío y marcado', async () => {
    const upload = await uploadServer();
    const id = await failed(upload, blurred);
    expect((await manual(upload, id)).status).toBe(204);
    expect(await upload.pending()).toMatchObject([
      { id, state: 'to-review', reason: { code: 'manual' }, canComplete: false },
    ]);
    const { draft } = (await (await upload.json('GET', `${path}/${id}`)).json()) as ReviewResponse;
    expect(draft).toMatchObject({
      store: { tradeName: 'Diarco Barrio' },
      totalCents: 7_708_215,
      date: null,
    });
    const fields = draft.flags.map((flag) => `${flag.field} ${flag.reason}`);
    expect(fields).toEqual(
      expect.arrayContaining([
        'date unread',
        'time unread',
        'receiptNumber unread',
        'lines.1.amountCents unread',
      ]),
    );
    // Ya no está fallido: no se completa dos veces.
    expect((await manual(upload, id)).status).toBe(409);
    await upload.server.close();
  });

  it('una foto cortada de la que se leyeron los renglones también se completa a mano', async () => {
    const upload = await uploadServer();
    await failed(upload, {
      ...diarcoTranscript,
      store: { tradeName: null, taxId: null },
      date: null,
      total: null,
    });
    expect(await upload.pending()).toMatchObject([{ failure: 'cut', canComplete: true }]);
    await upload.server.close();
  });

  it('sin nada leído no se completa a mano: se reintenta o se descarta', async () => {
    const upload = await uploadServer();
    const id = await failed(upload, null);
    expect(await upload.pending()).toMatchObject([{ canComplete: false }]);
    const response = await manual(upload, id);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'nothing-read' });
    expect((await manual(upload, crypto.randomUUID())).status).toBe(404);
    expect((await manual(upload, 'x')).status).toBe(404);
    // Uno que todavía se está mandando.
    const sending = await upload.reserve(1);
    expect(await (await manual(upload, sending)).json()).toEqual({ error: 'not-failed' });
    await upload.server.close();
  });
});
