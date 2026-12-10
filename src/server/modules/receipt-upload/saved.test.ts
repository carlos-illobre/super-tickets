// Guardar solo lo que cierra (03 · R2.3, R2.6, R6; diseño de receipt-upload, «El camino de un
// ticket», 4): el ticket sale de los tickets en curso, queda la compra con sus copias chicas, la
// foto original se borra y queda un aviso sin ver hasta que la aplicación lo muestra.
import type { PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { SavedNotice } from '@super-tickets/shared/contracts/receipt-upload';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoQrText, diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, uploadServer } from '../../testing/upload.ts';
import type { ReaderResult } from '../receipt-reader/index.ts';
import type { DB } from './tables.generated.ts';

const answer = (transcript = diarcoTranscript): ReaderResult => ({
  ok: true,
  transcript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
});

type Upload = Awaited<ReturnType<typeof uploadServer>>;

// Carga un ticket de `parts` fotos y espera a que termine de leerse.
async function load(upload: Upload, parts = 1, qrText: string | null = null) {
  const id = await upload.reserve(parts, qrText);
  for (let position = 1; position <= parts; position += 1)
    await upload.sendPart(id, position, await photo(position));
  await vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.id === id && t.state === 'reading')).toBe(false),
  );
  return id;
}

const pendingOf = async (upload: Upload) =>
  (await (await upload.json('GET', '/api/receipt-upload/pending')).json()) as {
    receipts: unknown[];
    notices: SavedNotice[];
  };

const endings = (upload: Upload) =>
  (upload.server.platform.db as Kysely<DB>)
    .selectFrom('receipt_reader.readings' as never)
    .select(['ending' as never, 'purchase_id' as never])
    .execute();

describe('guardar solo lo que cierra', () => {
  it('receipt-upload-E07, receipt-upload-E45: el ticket de Diarco se guarda solo, sale de los tickets en curso y deja el aviso «Guardada…»', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer());
    await load(upload);
    const { receipts, notices } = await pendingOf(upload);
    expect(receipts).toEqual([]);
    expect(notices).toEqual([
      {
        id: expect.any(String),
        kind: 'saved',
        purchaseId: expect.any(String),
        summary: {
          storeName: 'Diarco Barrio',
          // stores-E15: la marca del comercio, para el logo chico del aviso.
          chain: { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: expect.any(Number) },
          date: '2026-12-06',
          totalCents: 7_708_215,
          productCount: 5,
          notBalancedByCents: null,
        },
      },
    ]);
    const home = await (await upload.json('GET', '/api/home')).json();
    expect(home).toMatchObject({ hasPurchases: true, pending: { receipts: [], notices } });
    // La lectura queda como guardada, con su compra (08 · R3.2).
    expect(await endings(upload)).toEqual([
      { ending: 'saved', purchase_id: notices[0]?.purchaseId },
    ]);
    await upload.server.close();
  });

  it('receipt-upload-E29: un ticket en dos fotos guarda dos copias chicas, en orden, y las fotos originales se borran', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer());
    await load(upload, 2);
    const [notice] = (await pendingOf(upload)).notices as [SavedNotice];
    const detail = (await (
      await upload.json('GET', `/api/purchases/${notice.purchaseId}`)
    ).json()) as PurchaseDetail;
    expect(detail.copyCount).toBe(2);
    const copy = await upload.json('GET', `/api/purchases/${notice.purchaseId}/copies/1`);
    expect(copy.headers.get('Content-Type')).toBe('image/webp');
    expect(await upload.server.files.list(0)).toEqual([]);
    await upload.server.close();
  });

  it('un aviso que la aplicación ya mostró no vuelve a aparecer', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer());
    await load(upload);
    const { notices } = await pendingOf(upload);
    const seen = await upload.json('POST', '/api/receipt-upload/notices/seen', {
      ids: notices.map((notice) => notice.id),
    });
    expect(seen.status).toBe(204);
    expect((await pendingOf(upload)).notices).toEqual([]);
    const none = await upload.json('POST', '/api/receipt-upload/notices/seen', { ids: [] });
    expect(none.status).toBe(204);
    const bad = await upload.json('POST', '/api/receipt-upload/notices/seen', { ids: ['x'] });
    expect(bad.status).toBe(400);
    await upload.server.close();
  });

  it('un ticket que no cierra queda «Para revisar», sin compra ni aviso (03 · R2.4)', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer(unbalancedTranscript));
    const id = await load(upload);
    expect(await pendingOf(upload)).toMatchObject({
      receipts: [{ id, state: 'to-review' }],
      notices: [],
    });
    expect(await endings(upload)).toEqual([{ ending: 'pending-review', purchase_id: null }]);
    await upload.server.close();
  });

  it('un ticket cuyo total corrigió el QR queda para revisar, con el total del QR (02 · R2.2)', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer(unbalancedTranscript));
    const id = await load(upload, 1, diarcoQrText());
    expect((await upload.pending())[0]).toMatchObject({
      id,
      state: 'to-review',
      totalCents: 7_708_215,
    });
    await upload.server.close();
  });

  it('con el QR igual a lo leído, se guarda solo', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer());
    await load(upload, 1, diarcoQrText());
    expect((await pendingOf(upload)).notices).toHaveLength(1);
    await upload.server.close();
  });

  it('el mismo ticket guardado otra vez no se guarda dos veces: queda «Repetido» (03 · R5.1)', async () => {
    const upload = await uploadServer();
    upload.script.answer(answer());
    await load(upload);
    upload.script.answer(answer());
    const id = await load(upload);
    expect(await pendingOf(upload)).toMatchObject({
      receipts: [
        {
          id,
          state: 'duplicate',
          duplicate: { store: 'Diarco Barrio', date: '2026-12-06', totalCents: 7_708_215 },
        },
      ],
      notices: [{ kind: 'saved' }],
    });
    await upload.server.close();
  });
});
