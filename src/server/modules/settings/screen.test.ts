// Configuración de un solo pedido (08 · pantalla 1; diseño de settings): la tolerancia con su
// versión, el gasto y las lecturas del mes en curso, la dirección de los tickets por mail y los
// celulares con la huella de quien pregunta.
import type { Kysely } from 'kysely';
import { describe, expect, it } from 'vitest';
import { mailConfig, receiptsAddress } from '../../testing/mail.ts';
import { signInServer, signInWithGoogle, trustDevice } from '../../testing/sign-in.ts';
import type { DB } from '../receipt-reader/tables.generated.ts';

const settingsOf = async (server: Awaited<ReturnType<typeof signInServer>>, cookie: string) => {
  const response = await server.request('/api/settings', { headers: { Cookie: cookie } });
  return { status: response.status, body: await response.json() };
};

async function addReading(server: Awaited<ReturnType<typeof signInServer>>, at: string, n: number) {
  await (server.platform.db as Kysely<DB>)
    .insertInto('receipt_reader.readings')
    .values({
      id: `0190a0b0-0000-7000-8000-00000000000${n}`,
      started_at: new Date(at),
      reader: 'ai',
      model: 'claude-haiku-5-5',
      image_count: 1,
      duration_ms: 4000,
      cost_usd_micros: 13_272,
      outcome: 'read',
      ending: 'pending-review',
    })
    .execute();
}

describe('Configuración de una vez', () => {
  it('settings-E05: la tolerancia, el gasto del mes en curso, la dirección y los celulares', async () => {
    const server = await signInServer({}, { config: mailConfig });
    await trustDevice(server, 'pixel', 'Pixel 8');
    const { cookie } = await signInWithGoogle(server, 'moto');
    // Dos lecturas en diciembre (en la hora de Argentina) y una de noviembre, que no cuenta.
    await addReading(server, '2026-12-01T03:00:00Z', 1);
    await addReading(server, '2026-12-08T12:00:00Z', 2);
    await addReading(server, '2026-12-01T02:59:00Z', 3);
    const { status, body } = await settingsOf(server, cookie);
    expect(status).toBe(200);
    expect(body).toEqual({
      balanceToleranceCents: 10_000,
      toleranceVersion: 1,
      receiptsAddress,
      readingCostThisMonthMicroUsd: 26_544,
      readingCountThisMonth: 2,
      devices: {
        today: '2026-12-08',
        canTrustThisDevice: true,
        trustedDevices: [
          {
            id: expect.any(String),
            deviceName: 'Pixel 8',
            createdAt: '2026-12-08',
            lastUsedAt: { date: '2026-12-08', time: '12:00' },
            isThisDevice: false,
          },
        ],
      },
      services: expect.objectContaining({ canSave: false }),
    });
    await server.close();
  });

  it('la tolerancia cambiada viene con su versión nueva; sin buzón, sin dirección', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    await server.request('/api/settings/tolerance', {
      method: 'PUT',
      body: JSON.stringify({ balanceToleranceCents: 20_000, version: 1 }),
      headers: { Cookie: cookie },
    });
    const { body } = await settingsOf(server, cookie);
    expect(body).toMatchObject({
      balanceToleranceCents: 20_000,
      toleranceVersion: 2,
      receiptsAddress: null,
      readingCountThisMonth: 0,
      devices: { trustedDevices: [] },
    });
    await server.close();
  });

  it('sin sesión, 401', async () => {
    const server = await signInServer();
    expect((await server.request('/api/settings')).status).toBe(401);
    await server.close();
  });
});
