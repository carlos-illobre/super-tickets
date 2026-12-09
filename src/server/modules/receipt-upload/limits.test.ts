// Lo que no entra al cargar un ticket (03 · R1.3; diseño de receipt-upload, «Seguridad»).
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { photo, uploadServer } from '../../testing/upload.ts';
import type { DB } from './tables.generated.ts';

describe('los topes y lo que no se acepta (03 · R1.3)', () => {
  it('hasta 20 fotos por ticket: ni una reserva de 21 ni una parte fuera de las reservadas', async () => {
    const upload = await uploadServer();
    expect(
      (await upload.json('POST', '/api/receipt-upload/receipts', { partCount: 21, qrText: null }))
        .status,
    ).toBe(400);
    const id = await upload.reserve(20);
    expect((await upload.sendPart(id, 21, await photo())).status).toBe(400);
    expect((await upload.sendPart(id, 0, await photo())).status).toBe(400);
    await upload.server.close();
  });

  it('una parte de más de 2 MB no entra', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(1);
    const big = new Uint8Array(2 * 1024 * 1024 + 1);
    big.set([0xff, 0xd8, 0xff]);
    expect((await upload.sendPart(id, 1, big)).status).toBe(413);
    await upload.server.close();
  });

  it('un ticket de más de 20 MB normalizados no entra', async () => {
    const huge = new Uint8Array(11 * 1024 * 1024);
    const upload = await uploadServer({
      images: {
        normalize: async () => huge,
        copy: async () => 'unreadable',
        pdfInfo: async () => 'unreadable',
        pdfPages: async () => 'unreadable',
      },
    });
    const id = await upload.reserve(2);
    expect((await upload.sendPart(id, 1, await photo())).status).toBe(204);
    expect((await upload.sendPart(id, 2, await photo())).status).toBe(413);
    // Reemplazar la misma parte sí entra: no se cuenta dos veces.
    expect((await upload.sendPart(id, 1, await photo())).status).toBe(204);
    await upload.server.close();
  });

  it('lo que no es una foto, o no se puede abrir, no entra', async () => {
    const upload = await uploadServer();
    const id = await upload.reserve(1);
    expect((await upload.sendPart(id, 1, new TextEncoder().encode('<html>'))).status).toBe(400);
    const broken = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    expect((await upload.sendPart(id, 1, broken)).status).toBe(422);
    await upload.server.close();
  });

  it('un ticket que no existe es 404', async () => {
    const upload = await uploadServer();
    const unknown = '0190a0b0-0000-7000-8000-000000000009';
    expect((await upload.sendPart(unknown, 1, await photo())).status).toBe(404);
    expect((await upload.sendPart('no-es-un-id', 1, await photo())).status).toBe(404);
    expect((await upload.retry(unknown)).status).toBe(404);
    expect((await upload.retry('x')).status).toBe(404);
    expect((await upload.discard('x')).status).toBe(404);
    await upload.server.close();
  });

  it('el QR se interpreta en el servidor y se guarda con el ticket; uno que no se entiende, no', async () => {
    const upload = await uploadServer();
    const data = { ver: 1, fecha: '2026-12-06', cuit: 30607371799, ptoVta: 2809, tipoCmp: 6 };
    const p = Buffer.from(JSON.stringify({ ...data, nroCmp: 202637, importe: 77082.15 }));
    const good = await upload.reserve(
      1,
      `https://www.afip.gob.ar/fe/qr/?p=${p.toString('base64')}`,
    );
    const bad = await upload.reserve(1, 'https://www.afip.gob.ar/fe/qr/?p=no-es-base64');
    const db = upload.server.platform.db as Kysely<DB>;
    const qrOf = async (id: string) =>
      (
        await db
          .selectFrom('receipt_upload.pending_receipts')
          .select('qr')
          .where('id', '=', id)
          .executeTakeFirst()
      )?.qr;
    expect(await qrOf(good)).toEqual({
      taxId: '30607371799',
      date: '2026-12-06',
      receiptNumber: '02809-00202637',
      totalCents: 7708215,
    });
    expect(await qrOf(bad)).toBeNull();
    await upload.server.close();
  });

  it('la última parte mandada dos veces a la vez se lee una sola vez', async () => {
    const upload = await uploadServer();
    upload.script.answer({ ok: false, failure: { kind: 'timeout' }, costMicroUsd: 0, model: 'm' });
    const id = await upload.reserve(1);
    const both = await Promise.all([
      upload.sendPart(id, 1, await photo(1)),
      upload.sendPart(id, 1, await photo(1)),
    ]);
    expect(both.map((response) => response.status)).toContain(204);
    await vi.waitFor(async () =>
      expect(await upload.pending()).toMatchObject([{ state: 'failed' }]),
    );
    expect(upload.script.inputs).toHaveLength(1);
    await upload.server.close();
  });

  it('sin sesión no se carga nada', async () => {
    const upload = await uploadServer();
    const response = await upload.server.request('/api/receipt-upload/receipts', {
      method: 'POST',
      body: JSON.stringify({ partCount: 1, qrText: null }),
    });
    expect(response.status).toBe(401);
    await upload.server.close();
  });
});
