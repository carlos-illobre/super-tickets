import { createEvents } from '@carlos-illobre/server-kit';
import type { ReadingStep } from '@super-tickets/shared/contracts/receipt-reader';
import type { Kysely } from 'kysely';
import { describe, expect, it } from 'vitest';
import { scriptedReader } from '../../testing/reader.ts';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { testServer } from '../../testing/server.ts';
import type { PurchaseEvents } from '../purchases/index.ts';
import { type ReceiptInput, receiptReaderModule } from './index.ts';
import type { DB } from './tables.generated.ts';

const photos: ReceiptInput = {
  kind: 'images',
  images: [
    { bytes: new Uint8Array([1]), mediaType: 'image/jpeg' },
    { bytes: new Uint8Array([2]), mediaType: 'image/jpeg' },
  ],
};
const pendingReceiptId = '0190a0b0-0000-7000-8000-000000000001';

async function setup({ reportsSteps = true, limitMs = 120_000 } = {}) {
  const script = scriptedReader({ reportsSteps });
  const purchaseEvents = createEvents<PurchaseEvents>();
  const { module, reading } = receiptReaderModule({
    reader: script.reader,
    limitMs,
    purchaseEvents,
  });
  const server = await testServer([module]);
  const db = server.platform.db as Kysely<DB>;
  const rows = () => db.selectFrom('receipt_reader.readings').selectAll().execute();
  const steps: ReadingStep[] = [];
  const read = (input: ReceiptInput = photos) =>
    reading.read(input, { onStep: (step) => steps.push(step), pendingReceiptId });
  const publishSaved = (payload: PurchaseEvents['purchase-saved']) =>
    purchaseEvents.transaction(server.platform.db, (_trx, publish) =>
      publish('purchase-saved', payload),
    );
  return { script, reading, server, rows, steps, read, publishSaved };
}

describe('leer un ticket', () => {
  it('convierte lo leído, tilda los pasos en orden y registra la lectura con su costo', async () => {
    const { script, rows, steps, read } = await setup();
    script.next(async (_input, { onStep }) => {
      onStep('store-and-date');
      onStep('store-and-date');
      onStep('lines-and-discounts');
      return {
        ok: true,
        transcript: diarcoTranscript,
        costMicroUsd: 2100,
        model: 'claude-haiku-5-5',
      };
    });
    const outcome = await read();
    expect(outcome).toMatchObject({ ok: true, purchase: { totalCents: 7708215, flags: [] } });
    expect(steps).toEqual(['store-and-date', 'lines-and-discounts', 'total-check']);
    const [row] = await rows();
    expect(row).toMatchObject({
      id: outcome.readingId,
      reader: 'ai',
      model: 'claude-haiku-5-5',
      image_count: 2,
      duration_ms: 0,
      outcome: 'read',
      ending: 'pending-review',
      pending_receipt_id: pendingReceiptId,
      purchase_id: null,
      for_comparison: false,
      result: { store: { tradeName: 'Diarco Barrio' }, totalCents: 7708215 },
    });
    expect(Number(row?.cost_usd_micros)).toBe(2100);
    expect(row?.started_at).toEqual(new Date('2026-12-08T15:00:00Z'));
  });

  it('receipt-reader-E28: un lector que no informa sus pasos igual devuelve la compra, y se tildan juntos al terminar', async () => {
    const { script, steps, read } = await setup({ reportsSteps: false });
    script.answer({ ok: true, transcript: diarcoTranscript, costMicroUsd: 0, model: 'ocr' });
    expect(await read()).toMatchObject({ ok: true, purchase: { receiptNumber: '02809-00202637' } });
    expect(steps).toEqual(['store-and-date', 'lines-and-discounts', 'total-check']);
  });

  it('una lectura que falla queda registrada con lo que cobró, sin tildar pasos', async () => {
    const { script, rows, steps, read } = await setup();
    script.answer({
      ok: false,
      failure: { kind: 'unavailable' },
      costMicroUsd: 150,
      model: 'claude-haiku-5-5',
    });
    expect(await read()).toMatchObject({
      ok: false,
      failure: { kind: 'unavailable' },
      partial: null,
    });
    expect(steps).toEqual([]);
    const [row] = await rows();
    expect(row).toMatchObject({ outcome: 'unavailable', ending: 'failed', result: null });
    expect(Number(row?.cost_usd_micros)).toBe(150);
  });

  it('una lectura que falla con algo leído lo devuelve aparte', async () => {
    const { script, read } = await setup();
    script.answer({
      ok: false,
      failure: { kind: 'unreadable', detail: 'blurry' },
      transcript: { ...diarcoTranscript, lines: [] },
      costMicroUsd: 0,
      model: 'm',
    });
    expect(await read()).toMatchObject({ ok: false, partial: { totalCents: 7708215 } });
  });

  it('receipt-reader-E22: una foto que no es un ticket es una lectura fallida, sin nada leído', async () => {
    const { script, rows, read } = await setup();
    script.answer({
      ok: true,
      transcript: { ...diarcoTranscript, notAReceipt: true },
      costMicroUsd: 90,
      model: 'm',
    });
    expect(await read()).toMatchObject({
      ok: false,
      failure: { kind: 'not-a-receipt' },
      partial: null,
    });
    expect(await rows()).toMatchObject([{ outcome: 'not-a-receipt', ending: 'failed' }]);
  });

  it('receipt-reader-E23: una foto borrosa de la que se leyó el comercio y el total falla y devuelve lo leído', async () => {
    const { script, rows, read } = await setup();
    const blurred = diarcoTranscript.lines.map((line) => ({
      ...line,
      quantity: null,
      unitPrice: null,
      amount: null,
    }));
    script.answer({
      ok: true,
      transcript: { ...diarcoTranscript, date: null, lines: blurred },
      costMicroUsd: 80,
      model: 'm',
    });
    expect(await read()).toMatchObject({
      ok: false,
      failure: { kind: 'unreadable', detail: 'blurry' },
      partial: { store: { tradeName: 'Diarco Barrio' }, totalCents: 7708215 },
    });
    expect(await rows()).toMatchObject([{ outcome: 'unreadable', ending: 'failed' }]);
  });

  it('sin renglones, comercio, fecha ni total la foto es borrosa; con renglones pero sin las puntas, cortada', async () => {
    const { script, read } = await setup();
    const edgeless = {
      ...diarcoTranscript,
      store: { tradeName: null, taxId: null },
      date: null,
      total: null,
    };
    script.answer({
      ok: true,
      transcript: { ...edgeless, lines: [] },
      costMicroUsd: 0,
      model: 'm',
    });
    script.answer({ ok: true, transcript: edgeless, costMicroUsd: 0, model: 'm' });
    expect(await read()).toMatchObject({ failure: { kind: 'unreadable', detail: 'blurry' } });
    expect(await read()).toMatchObject({ failure: { kind: 'unreadable', detail: 'cut' } });
  });

  it('corta la lectura al pasar el plazo (02 · R5.3)', async () => {
    const { script, read } = await setup({ limitMs: 20 });
    script.next(
      (_input, { signal }) =>
        new Promise((resolve) => {
          signal.addEventListener('abort', () =>
            resolve({ ok: false, failure: { kind: 'timeout' }, costMicroUsd: 0, model: 'm' }),
          );
        }),
    );
    expect(await read()).toMatchObject({ ok: false, failure: { kind: 'timeout' } });
  });

  it('cuenta las imágenes de un PDF por sus páginas y ninguna en un mail', async () => {
    const { script, rows, read } = await setup();
    const failed = {
      ok: false as const,
      failure: { kind: 'no-key' as const },
      costMicroUsd: 0,
      model: 'm',
    };
    script.answer(failed);
    script.answer(failed);
    await read({ kind: 'pdf', bytes: new Uint8Array([1]), pageCount: 3 });
    await read({ kind: 'text', text: 'un ticket por mail' });
    expect((await rows()).map((row) => row.image_count).sort()).toEqual([0, 3]);
  });

  it('una lectura que la prueba no preparó falla', async () => {
    const { read } = await setup();
    await expect(read()).rejects.toThrow('Una lectura que la prueba no preparó');
  });

  it('dice cómo terminó el ticket de cada lectura: con «compra guardada», en la transacción de guardar (08 · R3.2)', async () => {
    const { script, reading, rows, read, publishSaved } = await setup();
    script.answer({ ok: true, transcript: diarcoTranscript, costMicroUsd: 0, model: 'm' });
    const { readingId } = await read();
    const purchaseId = '0190a0b0-0000-7000-8000-000000000002';
    await publishSaved({ purchaseId, readingId: null });
    expect(await rows()).toMatchObject([{ ending: 'pending-review', purchase_id: null }]);
    await publishSaved({ purchaseId, readingId });
    expect(await rows()).toMatchObject([{ ending: 'saved', purchase_id: purchaseId }]);
    await reading.setEnding(readingId, 'discarded');
    expect(await rows()).toMatchObject([{ ending: 'discarded', purchase_id: null }]);
  });
});
