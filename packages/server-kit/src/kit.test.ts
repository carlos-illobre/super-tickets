import { PGlite } from '@electric-sql/pglite';
import { Kysely, sql } from 'kysely';
import { PGliteDialect } from 'kysely-pglite-dialect';
import { describe, expect, it, vi } from 'vitest';
import { fixedClock, systemClock } from './clock.ts';
import { createEvents } from './events.ts';
import { newId } from './ids.ts';
import { createRateLimiter } from './rate-limit.ts';
import { createShutdown } from './shutdown.ts';

describe('el reloj', () => {
  it('el del sistema da la hora de ahora; el fijo, la que se le dice', () => {
    expect(Math.abs(systemClock.now().getTime() - Date.now())).toBeLessThan(1000);
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    clock.advance(1500);
    expect(clock.now().toISOString()).toBe('2026-12-08T12:00:01.500Z');
  });
});

describe('los identificadores', () => {
  it('son UUID v7, ordenados por el momento en que se crean', () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const first = newId(clock);
    clock.advance(1);
    const second = newId(clock);
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first < second).toBe(true);
    expect(first.slice(0, 13)).toBe('01a25586-6200');
  });
});

describe('el límite de pedidos', () => {
  it('cuenta por clave en ventanas fijas y dice cuándo reintentar', () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const limiter = createRateLimiter(clock);
    const window = { max: 2, windowMs: 60_000 };
    expect(limiter.hit('a', window).allowed).toBe(true);
    expect(limiter.hit('a', window).allowed).toBe(true);
    clock.advance(10_000);
    expect(limiter.hit('a', window)).toEqual({ allowed: false, retryAfterMs: 50_000 });
    expect(limiter.hit('b', window).allowed).toBe(true);
    clock.advance(50_000);
    expect(limiter.hit('a', window).allowed).toBe(true);
    expect(limiter.hit('c', { max: 0, windowMs: 1 }).allowed).toBe(false);
  });

  it('con muchas claves barre las vencidas, como mucho una vez por tanto', () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const limiter = createRateLimiter(clock, { above: 2, everyMs: 1_000 });
    const window = { max: 1, windowMs: 100 };
    limiter.hit('a', window);
    limiter.hit('b', window);
    clock.advance(200);
    limiter.hit('c', window);
    expect(limiter.size()).toBe(1);
    limiter.hit('d', window);
    clock.advance(200);
    limiter.hit('e', window);
    expect(limiter.size()).toBe(3);
  });

  it('al barrer deja las ventanas que siguen abiertas', () => {
    const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
    const limiter = createRateLimiter(clock, { above: 1, everyMs: 0 });
    limiter.hit('a', { max: 1, windowMs: 100 });
    clock.advance(50);
    limiter.hit('b', { max: 1, windowMs: 100 });
    expect(limiter.size()).toBe(2);
  });
});

describe('los eventos', () => {
  const open = () => new Kysely<unknown>({ dialect: new PGliteDialect(new PGlite()) });
  type Events = { saved: { id: string }; ignored: { at: number } };

  it('los que escuchan corren en la transacción; lo de después, recién al confirmarla', async () => {
    const db = open();
    await sql`create table seen (id text)`.execute(db);
    const events = createEvents<Events>();
    const after = vi.fn();
    events.on('saved', async ({ id }, trx) => {
      await sql`insert into seen values (${id})`.execute(trx);
      return () => after(id);
    });
    events.on('saved', async () => undefined);
    const result = await events.transaction(db, async (_trx, publish) => {
      await publish('saved', { id: 'x' });
      await publish('ignored', { at: 1 });
      expect(after).not.toHaveBeenCalled();
      return 'listo';
    });
    expect(result).toBe('listo');
    expect(after).toHaveBeenCalledWith('x');
    expect((await sql`select id from seen`.execute(db)).rows).toEqual([{ id: 'x' }]);
    await db.destroy();
  });

  it('si la transacción se deshace, no queda nada ni corre lo de después', async () => {
    const db = open();
    await sql`create table seen (id text)`.execute(db);
    const events = createEvents<Events>();
    const after = vi.fn();
    events.on('saved', async ({ id }, trx) => {
      await sql`insert into seen values (${id})`.execute(trx);
      return after;
    });
    await expect(
      events.transaction(db, async (_trx, publish) => {
        await publish('saved', { id: 'x' });
        throw new Error('falla');
      }),
    ).rejects.toThrow('falla');
    expect(after).not.toHaveBeenCalled();
    expect((await sql`select id from seen`.execute(db)).rows).toEqual([]);
    await db.destroy();
  });
});

describe('el apagado', () => {
  it('espera las tareas en curso y no toma nuevas', async () => {
    const shutdown = createShutdown();
    let finish = () => {};
    const done = vi.fn();
    shutdown.run(() => new Promise<void>((resolve) => (finish = resolve)).then(done));
    shutdown.run(() => Promise.reject(new Error('la tarea anota su error')));
    const draining = shutdown.drain(1_000);
    expect(shutdown.closing).toBe(true);
    expect(shutdown.run(async () => undefined)).toBe(false);
    finish();
    expect(await draining).toBe(true);
    expect(done).toHaveBeenCalled();
  });

  it('pasado el tope deja de esperar', async () => {
    const shutdown = createShutdown();
    expect(shutdown.closing).toBe(false);
    shutdown.run(() => new Promise(() => {}));
    expect(await shutdown.drain(10)).toBe(false);
  });
});
