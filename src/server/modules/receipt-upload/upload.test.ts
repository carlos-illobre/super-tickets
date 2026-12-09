// Cargar un ticket desde la cámara, del lado del servidor (03 · R1, R2; diseño de receipt-upload).
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, uploadServer } from '../../testing/upload.ts';
import type { ReaderFailure, ReaderResult } from '../receipt-reader/index.ts';
import type { DB } from './tables.generated.ts';

const read: ReaderResult = {
  ok: true,
  transcript: unbalancedTranscript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
};

const parts = (server: Awaited<ReturnType<typeof uploadServer>>['server']) =>
  (server.platform.db as Kysely<DB>)
    .selectFrom('receipt_upload.receipt_parts')
    .selectAll()
    .orderBy('position')
    .execute();

describe('cargar un ticket', () => {
  it('receipt-upload-E04: reserva el ticket, recibe las partes y, con la última, lo lee y queda para revisar', async () => {
    const upload = await uploadServer();
    const pause = Promise.withResolvers<void>();
    upload.script.next(async (input, { onStep }) => {
      expect(input).toMatchObject({ kind: 'images', images: [{ mediaType: 'image/jpeg' }, {}] });
      onStep('store-and-date');
      await pause.promise;
      return read;
    });
    const id = await upload.reserve(2);
    expect(await upload.pending()).toMatchObject([{ id, state: 'sending', partCount: 2 }]);
    expect((await upload.sendPart(id, 1, await photo(1))).status).toBe(204);
    expect(await upload.pending()).toMatchObject([{ state: 'sending' }]);
    expect((await upload.sendPart(id, 2, await photo(2))).status).toBe(204);
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([
        { state: 'reading', stepsDone: ['store-and-date'] },
      ]),
    );
    pause.resolve();
    await vi.waitFor(async () =>
      expect(await upload.pending()).toEqual([
        {
          id,
          source: 'camera',
          state: 'to-review',
          createdAt: '2026-12-08T15:00:00.000Z',
          partCount: 2,
          stepsDone: ['store-and-date', 'lines-and-discounts', 'total-check'],
          failure: null,
          store: 'Diarco Barrio',
          totalCents: 7583215,
          reason: { code: 'not-balanced', cents: 125000 },
          canComplete: false,
          duplicate: null,
        },
      ]),
    );
    expect(await (await upload.json('GET', '/api/receipt-upload/pending')).json()).toEqual({
      receipts: await upload.pending(),
      notices: [],
    });
    // Las fotos van normalizadas al almacén (ADR-011), no como llegaron.
    const stored = await parts(upload.server);
    expect(stored).toHaveLength(2);
    expect(await upload.server.files.read(stored[0]?.file_hash as string)).toBeDefined();
    await upload.server.close();
  });

  it('una lectura que falla deja el ticket «no se pudo leer» con su motivo', async () => {
    const upload = await uploadServer();
    const failing = (failure: ReaderFailure) =>
      upload.script.answer({ ok: false, failure, costMicroUsd: 0, model: 'm' });
    failing({ kind: 'unreadable', detail: 'blurry' });
    failing({ kind: 'no-credit' });
    const blurry = await upload.reserve(1);
    await upload.sendPart(blurry, 1, await photo(1));
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ state: 'failed', failure: 'blurry' }]),
    );
    upload.server.clock.advance(1000);
    const broke = await upload.reserve(1);
    await upload.sendPart(broke, 1, await photo(2));
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([
        { id: broke, failure: 'no-credit' },
        { id: blurry },
      ]),
    );
    await upload.server.close();
  });

  it('receipt-upload-E06: dos tickets leyéndose; el segundo termina antes y no espera al primero', async () => {
    const upload = await uploadServer();
    const first = Promise.withResolvers<void>();
    upload.script.next(async () => {
      await first.promise;
      return read;
    });
    upload.script.answer({ ...read, transcript: { ...unbalancedTranscript, total: '10,00' } });
    const a = await upload.reserve(1);
    await upload.sendPart(a, 1, await photo(1));
    const b = await upload.reserve(1);
    await upload.sendPart(b, 1, await photo(2));
    await vi.waitFor(async () => {
      const states = Object.fromEntries((await upload.pending()).map((t) => [t.id, t.state]));
      expect(states).toEqual({ [a]: 'reading', [b]: 'to-review' });
    });
    first.resolve();
    await vi.waitFor(async () =>
      expect((await upload.pending()).map((t) => t.state)).toEqual(['to-review', 'to-review']),
    );
    await upload.server.close();
  });

  it('una parte repetida reemplaza a la de su lugar y su foto vieja se borra', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(2);
    await upload.sendPart(id, 1, await photo(1));
    const [old] = await parts(upload.server);
    await upload.sendPart(id, 1, await photo(3));
    const [now] = await parts(upload.server);
    expect(now?.file_hash).not.toBe(old?.file_hash);
    expect(await upload.server.files.read(old?.file_hash as string)).toBeUndefined();
    // La misma foto otra vez no borra nada.
    await upload.sendPart(id, 1, await photo(3));
    expect(await upload.server.files.read(now?.file_hash as string)).toBeDefined();
    await upload.server.close();
  });
});

describe('cuando no se puede mandar', () => {
  it('receipt-upload-E05: sin partes por 2 minutos queda «no se pudo mandar»; «Reintentar» lo vuelve a recibir', async () => {
    const upload = await uploadServer();
    upload.script.answer(read);
    const id = await upload.reserve(2);
    await upload.sendPart(id, 1, await photo(1));
    upload.server.clock.advance(120_001);
    expect(await upload.pending()).toMatchObject([{ id, state: 'send-failed' }]);
    expect((await upload.sendPart(id, 2, await photo(2))).status).toBe(409);
    expect((await upload.retry(id)).status).toBe(204);
    expect(await upload.pending()).toMatchObject([{ state: 'sending' }]);
    expect((await upload.sendPart(id, 2, await photo(2))).status).toBe(204);
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ state: 'to-review' }]),
    );
    expect((await upload.retry(id)).status).toBe(409);
    await upload.server.close();
  });

  it('receipt-upload-E52: un ticket que dejó de mandarse (la aplicación se cerró) queda «no se pudo mandar»', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(3);
    upload.server.clock.advance(121_000);
    expect(await upload.pending()).toMatchObject([{ id, state: 'send-failed', partCount: 3 }]);
    await upload.server.close();
  });

  it('receipt-upload-E32: «Descartar» borra el ticket y sus fotos', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(2);
    await upload.sendPart(id, 1, await photo(1));
    const [part] = await parts(upload.server);
    expect((await upload.discard(id)).status).toBe(204);
    expect(await upload.pending()).toEqual([]);
    expect(await parts(upload.server)).toEqual([]);
    expect(await upload.server.files.read(part?.file_hash as string)).toBeUndefined();
    expect((await upload.discard(id)).status).toBe(404);
    // Uno sin ninguna parte, también.
    expect((await upload.discard(await upload.reserve(1))).status).toBe(204);
    await upload.server.close();
  });

  it('una foto que es también de otro ticket no se borra al descartar uno', async () => {
    const upload = await uploadServer();
    const same = await photo(5);
    const a = await upload.reserve(2);
    const b = await upload.reserve(2);
    await upload.sendPart(a, 1, same);
    await upload.sendPart(b, 1, same);
    const [part] = await parts(upload.server);
    await upload.discard(a);
    expect(await upload.server.files.read(part?.file_hash as string)).toBeDefined();
    await upload.server.close();
  });

  it('descartar un ticket leído dice cómo terminó su lectura; uno que se está leyendo no se descarta', async () => {
    const upload = await uploadServer();
    const pause = Promise.withResolvers<void>();
    upload.script.next(async () => {
      await pause.promise;
      return read;
    });
    const id = await upload.reserve(1);
    await upload.sendPart(id, 1, await photo());
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ state: 'reading' }]),
    );
    expect((await upload.discard(id)).status).toBe(409);
    pause.resolve();
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ state: 'to-review' }]),
    );
    expect((await upload.discard(id)).status).toBe(204);
    const db = upload.server.platform.db as Kysely<{
      'receipt_reader.readings': { ending: string };
    }>;
    expect(await db.selectFrom('receipt_reader.readings').select('ending').execute()).toEqual([
      { ending: 'discarded' },
    ]);
    await upload.server.close();
  });
});
