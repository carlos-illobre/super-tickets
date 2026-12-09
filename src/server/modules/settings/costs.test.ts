// Lo que cuesta leer tickets, del lado del servidor (08 · R3; 02 · R1.5): el gasto de cada mes y las
// lecturas del mes pedido, contadas en la hora de Argentina.
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { signInServer, signInWithGoogle, type TestServer } from '../../testing/sign-in.ts';
import { photo, uploadServer } from '../../testing/upload.ts';
import type { DB } from '../receipt-reader/tables.generated.ts';

const path = '/api/settings/reading-costs';

let next = 0;
async function addReading(
  server: TestServer,
  startedAt: string,
  costMicroUsd: number,
  ending: 'pending-review' | 'failed' = 'pending-review',
) {
  next += 1;
  const id = `0190a0b0-0000-7000-8000-${String(next).padStart(12, '0')}`;
  await (server.platform.db as Kysely<DB>)
    .insertInto('receipt_reader.readings')
    .values({
      id,
      started_at: new Date(startedAt),
      reader: 'ai',
      model: 'claude-haiku-5-5',
      image_count: 2,
      duration_ms: 6100,
      cost_usd_micros: costMicroUsd,
      outcome: ending === 'failed' ? 'unreadable' : 'read',
      ending,
    })
    .execute();
  return id;
}

async function setup() {
  const server = await signInServer();
  const { cookie } = await signInWithGoogle(server);
  const costs = async (month: string) =>
    (await server.request(`${path}?month=${month}`, { headers: { Cookie: cookie } })).json();
  return { server, costs };
}

describe('lo que cuesta leer tickets', () => {
  it('settings-E05: 12 lecturas de diciembre por US$ 0,15, cada una con su costo, la más nueva arriba', async () => {
    const { server, costs } = await setup();
    for (let day = 1; day <= 12; day++) {
      const cost = day === 12 ? 4000 : 13_272;
      await addReading(server, `2026-12-${String(day).padStart(2, '0')}T15:00:00Z`, cost);
    }
    const answer = await costs('2026-12');
    expect(answer.months).toEqual([{ month: '2026-12', totalMicroUsd: 149_992 }]);
    expect(answer.readings).toHaveLength(12);
    expect(answer.readings[0]).toEqual({
      id: expect.any(String),
      startedAt: '2026-12-12T15:00:00.000Z',
      reader: 'ai',
      imageCount: 2,
      durationMs: 6100,
      costMicroUsd: 4000,
      ending: 'pending-review',
      purchaseId: null,
      purchase: null,
    });
  });

  it('settings-E07: una lectura que guardó la compra de Diarco dice su cadena y su total, para abrirla', async () => {
    const upload = await uploadServer();
    upload.script.answer({
      ok: true,
      transcript: diarcoTranscript,
      costMicroUsd: 2100,
      model: 'm',
    });
    const id = await upload.reserve(1);
    await upload.sendPart(id, 1, await photo());
    await vi.waitFor(async () => expect(await upload.pending()).toEqual([]));
    const answer = await (await upload.json('GET', `${path}?month=2026-12`)).json();
    expect(answer.readings).toEqual([
      expect.objectContaining({
        ending: 'saved',
        purchaseId: expect.any(String),
        purchase: { storeName: 'Diarco Barrio', totalCents: 7_708_215 },
      }),
    ]);
    await upload.server.close();
  });

  it('settings-E06: una lectura fallida que el lector cobró aparece con su costo', async () => {
    const { server, costs } = await setup();
    await addReading(server, '2026-12-08T12:00:00Z', 3100, 'failed');
    expect((await costs('2026-12')).readings).toMatchObject([
      { costMicroUsd: 3100, ending: 'failed' },
    ]);
  });

  it('el mes se cuenta en la hora de Argentina; los meses anteriores con su gasto', async () => {
    const { server, costs } = await setup();
    // El 1 de diciembre a la 1 de la mañana en UTC es todavía 30 de noviembre en Buenos Aires.
    await addReading(server, '2026-12-01T01:00:00Z', 2000);
    await addReading(server, '2026-12-01T04:00:00Z', 5000);
    await addReading(server, '2026-10-15T15:00:00Z', 1000);
    const answer = await costs('2026-11');
    expect(answer.months).toEqual([
      { month: '2026-10', totalMicroUsd: 1000 },
      { month: '2026-11', totalMicroUsd: 2000 },
      { month: '2026-12', totalMicroUsd: 5000 },
    ]);
    expect(answer.readings).toMatchObject([{ costMicroUsd: 2000 }]);
    expect((await costs('2026-09')).readings).toEqual([]);
  });

  it('un mes que no es YYYY-MM es 400; sin sesión, 401', async () => {
    const { server, costs } = await setup();
    expect(await costs('2026-13')).toMatchObject({ error: 'invalid-month' });
    expect((await server.request(`${path}?month=2026-12`)).status).toBe(401);
  });
});
