// Qué pasa por revisión y con qué motivo (03 · R4.1; 05 · R1.4): la tarjeta de Inicio trae el primer
// motivo, y un ticket sin CUIT solo va a revisión si no hay un comercio sin CUIT de ese nombre.
import type { Transcript } from '@super-tickets/shared/contracts/receipt-reader';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, type UploadServer, uploadServer } from '../../testing/upload.ts';

// Un comprobante sin CUIT de un almacén, que cierra.
const almacen: Transcript = {
  ...diarcoTranscript,
  store: { tradeName: 'ALMACEN DON JOSE', taxId: null },
};

async function load(upload: UploadServer, transcript: Transcript) {
  upload.script.answer({ ok: true, transcript, costMicroUsd: 2100, model: 'claude-haiku-5-5' });
  const id = await upload.reserve(1);
  await upload.sendPart(id, 1, await photo(1));
  await vi.waitFor(async () =>
    expect((await upload.pending()).some((t) => t.state === 'reading')).toBe(false),
  );
  return id;
}

const purchaseCount = async (upload: UploadServer) =>
  (
    await (upload.server.platform.db as Kysely<{ 'purchases.purchases': { id: string } }>)
      .selectFrom('purchases.purchases')
      .select('id')
      .execute()
  ).length;

describe('el motivo para revisar', () => {
  it('receipt-upload-E16: un ticket que no cierra por $ 1.250 queda para revisar con ese motivo', async () => {
    const upload = await uploadServer();
    const id = await load(upload, unbalancedTranscript);
    expect(await upload.pending()).toMatchObject([
      { id, state: 'to-review', reason: { code: 'not-balanced', cents: 125_000 } },
    ]);
    await upload.server.close();
  });

  it('un ticket sin CUIT, sin un comercio sin CUIT de ese nombre, queda para elegir el comercio', async () => {
    const upload = await uploadServer();
    const id = await load(upload, almacen);
    expect(await upload.pending()).toMatchObject([
      { id, state: 'to-review', reason: { code: 'no-tax-id', cents: null } },
    ]);
    expect(await purchaseCount(upload)).toBe(0);
    await upload.server.close();
  });

  it('stores-E11: con el comercio sin CUIT «Almacén Don José», otro comprobante sin CUIT que dice «ALMACEN DON JOSE» y cierra se guarda solo', async () => {
    const upload = await uploadServer();
    await (upload.server.platform.db as Kysely<{ 'stores.stores': Record<string, unknown> }>)
      .insertInto('stores.stores')
      .values({
        id: '0190a0b0-0000-7000-8000-0000000000aa',
        tax_id: null,
        name: 'Almacén Don José',
        read_name: 'Almacén Don José',
        name_key: 'almacen don jose',
      })
      .execute();
    await load(upload, almacen);
    expect(await upload.pending()).toEqual([]);
    expect(await purchaseCount(upload)).toBe(1);
    // Va a ese comercio: no se crea otro.
    const stores = await (upload.server.platform.db as Kysely<{ 'stores.stores': { id: string } }>)
      .selectFrom('stores.stores')
      .select('id')
      .execute();
    expect(stores).toEqual([{ id: '0190a0b0-0000-7000-8000-0000000000aa' }]);
    await upload.server.close();
  });
});
