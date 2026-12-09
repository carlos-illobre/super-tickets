import { createRateLimiter, fixedClock } from '@carlos-illobre/server-kit';
import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { createAttempts } from './attempts.ts';
import { createOneUse } from './one-use.ts';

// Lo de un solo uso en memoria, con la forma de las consultas de quien usa el paquete.
function memory() {
  const rows = new Map<string, { expiresAt: Date; with_: string }>();
  return {
    rows,
    removeExpired: async (now: Date) => {
      for (const [value, row] of rows) if (row.expiresAt <= now) rows.delete(value);
    },
    countLive: async (now: Date) => [...rows.values()].filter((row) => row.expiresAt > now).length,
    insert: async (value: string, expiresAt: Date, with_: string) =>
      void rows.set(value, { expiresAt, with_ }),
    take: async (value: string, now: Date) => {
      const row = rows.get(value);
      rows.delete(value);
      return row && row.expiresAt > now ? row.with_ : undefined;
    },
  };
}

describe('lo de un solo uso', () => {
  it('se usa una vez y antes de vencer', async () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const once = createOneUse(memory(), clock, 100);
    const first = (await once.issue(60_000, 'google')) as string;
    expect(Buffer.from(first, 'base64url')).toHaveLength(32);
    expect(await once.take(first)).toBe('google');
    expect(await once.take(first)).toBeUndefined();
    const late = (await once.issue(60_000, 'google')) as string;
    clock.advance(60_000);
    expect(await once.take(late)).toBeUndefined();
  });

  it('con el tope de vivos no da más hasta que vencen', async () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const data = memory();
    const once = createOneUse(data, clock, 2);
    await once.issue(1_000, 'a');
    await once.issue(2_000, 'b');
    expect(await once.issue(1_000, 'c')).toBeUndefined();
    clock.advance(1_000);
    expect(await once.issue(1_000, 'c')).toBeDefined();
    expect(data.rows.size).toBe(2);
  });
});

describe('los intentos de entrar', () => {
  it('pasado el tope de una clave, 429 con cuándo reintentar', async () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const attempts = createAttempts(createRateLimiter(clock), { max: 2, windowMs: 60_000 });
    const http = new Hono();
    http.get(
      '/:device',
      (c) => attempts(c, ['ip:1', `device:${c.req.param('device')}`]) ?? c.text('ok'),
    );
    expect((await http.request('/a')).status).toBe(200);
    expect((await http.request('/b')).status).toBe(200);
    const refused = await http.request('/c');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe('60');
    expect(await refused.json()).toEqual({ error: 'too-many-requests' });
  });
});
