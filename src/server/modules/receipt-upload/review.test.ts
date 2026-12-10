// La revisión, del lado del servidor (03 · pantalla 3; R4.2, R4.3, R4.5): el ticket para revisar con
// la tolerancia vigente, sus fotos sin que queden en el celular y lo corregido, que queda guardado en
// el ticket aunque Carlos salga sin guardar.
import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { diarcoRead } from '@super-tickets/shared/testing';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';
import type { DB } from './tables.generated.ts';

const path = '/api/receipt-upload/receipts';

// Un ticket de Diarco que no cierra por $ 1.250, para revisar.
async function toReview(upload: UploadServer, parts = 1) {
  upload.script.answer({
    ok: true,
    transcript: unbalancedTranscript,
    costMicroUsd: 2100,
    model: 'claude-haiku-5-5',
  });
  const id = await upload.reserve(parts);
  for (let position = 1; position <= parts; position += 1)
    await upload.sendPart(id, position, await photo(position));
  await vi.waitFor(async () =>
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review' }]),
  );
  return id;
}

const review = async (upload: UploadServer, id: string) =>
  (await (await upload.json('GET', `${path}/${id}`)).json()) as ReviewResponse;

describe('el ticket para revisar', () => {
  it('trae lo leído, la versión y la tolerancia vigente', async () => {
    const upload = await uploadServer();
    const id = await toReview(upload, 2);
    const ticket = await review(upload, id);
    expect(ticket).toMatchObject({ id, source: 'camera', partCount: 2, toleranceCents: 10_000 });
    expect(ticket.draft).toMatchObject({ totalCents: 7_583_215, lines: { length: 6 } });
    await upload.server.close();
  });

  it('uno que no está para revisar, o que no existe, no se revisa', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(1);
    expect((await upload.json('GET', `${path}/${id}`)).status).toBe(409);
    expect((await upload.json('GET', `${path}/${id}/parts/1`)).status).toBe(409);
    const body = { draft: diarcoRead, version: 0 };
    expect((await upload.json('PUT', `${path}/${id}/draft`, body)).status).toBe(409);
    const missing = '0190a0b0-0000-7000-8000-0000000000ff';
    expect((await upload.json('GET', `${path}/${missing}`)).status).toBe(404);
    expect((await upload.json('GET', `${path}/otro`)).status).toBe(404);
    await upload.server.close();
  });

  it('«Ver foto» trae cada foto normalizada, sin que quede guardada en el celular', async () => {
    const upload = await uploadServer();
    const id = await toReview(upload, 2);
    const response = await upload.json('GET', `${path}/${id}/parts/2`);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/jpeg');
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
    expect((await upload.json('GET', `${path}/${id}/parts/3`)).status).toBe(404);
    // Una foto que ya no está en el almacén tampoco.
    const [part] = await (upload.server.platform.db as Kysely<DB>)
      .selectFrom('receipt_upload.receipt_parts')
      .select('file_hash')
      .where('position', '=', 1)
      .execute();
    await upload.server.platform.files.remove(part?.file_hash as string);
    expect((await upload.json('GET', `${path}/${id}/parts/1`)).status).toBe(404);
    await upload.server.close();
  });
});

describe('lo corregido', () => {
  it('receipt-upload-E35: un importe corregido sigue ahí al volver, y la tarjeta de Inicio dice cómo quedó', async () => {
    const upload = await uploadServer();
    const id = await toReview(upload);
    const { draft, version } = await review(upload, id);
    const corrected = { ...draft, totalCents: 7_708_215 };
    const response = await upload.json('PUT', `${path}/${id}/draft`, { draft: corrected, version });
    expect(await response.json()).toEqual({ version: version + 1 });
    expect(await review(upload, id)).toMatchObject({ version: version + 1, draft: corrected });
    // Ya cierra: no queda ningún motivo más que el de revisar lo que se corrigió.
    expect(await upload.pending()).toMatchObject([{ id, state: 'to-review', reason: null }]);
    await upload.server.close();
  });

  it('sobre una versión vieja no se guarda: otro celular ya lo cambió', async () => {
    const upload = await uploadServer();
    const id = await toReview(upload);
    const { draft, version } = await review(upload, id);
    await upload.json('PUT', `${path}/${id}/draft`, { draft, version });
    const stale = await upload.json('PUT', `${path}/${id}/draft`, { draft, version });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toEqual({ error: 'stale' });
    await upload.server.close();
  });

  it('un borrador que no cumple el contrato o pasa el tope no entra', async () => {
    const upload = await uploadServer();
    const id = await toReview(upload);
    const { draft, version } = await review(upload, id);
    const long = { ...draft, receiptNumber: 'x'.repeat(201) };
    expect((await upload.json('PUT', `${path}/${id}/draft`, { draft: long, version })).status).toBe(
      400,
    );
    const lines = Array.from({ length: 300 }, () => ({
      ...draft.lines[0],
      description: 'x'.repeat(200),
      cleanName: 'x'.repeat(200),
      code: 'x'.repeat(200),
      discounts: Array.from({ length: 10 }, () => ({ name: 'x'.repeat(200), amountCents: 1 })),
    }));
    const huge = await upload.json('PUT', `${path}/${id}/draft`, {
      draft: { ...draft, lines },
      version,
    });
    expect(huge.status).toBe(413);
    await upload.server.close();
  });
});
