import { fixedClock } from '@carlos-illobre/server-kit';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { clearSessionCookie, readSessionCookie, writeSessionCookie } from './cookie.ts';
import { createSessions, newToken, type Session, tokenHash } from './sessions.ts';

const minute = 60_000;
const limits = { idleMs: 12 * 60 * minute, maxMs: 24 * 60 * minute, touchEveryMs: minute };

function setup() {
  const clock = fixedClock(new Date('2026-12-08T12:00:00Z'));
  const stored = new Map<string, Session>();
  const data = {
    findOpen: vi.fn(async (hash: Uint8Array) => stored.get(Buffer.from(hash).toString('hex'))),
    touch: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
  };
  const sessions = createSessions(data, clock, limits);
  const open = (id: string) => {
    const token = newToken();
    const now = clock.now();
    const session = { id, deviceId: 'd', createdAt: now, lastSeenAt: now };
    stored.set(Buffer.from(tokenHash(token)).toString('hex'), session);
    return token;
  };
  return { clock, data, sessions, open };
}

describe('las sesiones', () => {
  it('el pase es de 32 bytes al azar y la base guarda solo su huella', () => {
    const token = newToken();
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
    expect(tokenHash(token)).toHaveLength(32);
    expect(newToken()).not.toBe(token);
  });

  it('una vista queda en memoria: el próximo pedido no consulta la base', async () => {
    const { data, sessions, open } = setup();
    const token = open('s1');
    expect(sessions.idOf(token)).toBeUndefined();
    expect((await sessions.resolve(token))?.id).toBe('s1');
    expect((await sessions.resolve(token))?.id).toBe('s1');
    expect(data.findOpen).toHaveBeenCalledTimes(1);
    expect(sessions.idOf(token)).toBe('s1');
    expect(await sessions.resolve(newToken())).toBeUndefined();
  });

  it('el último uso se escribe como mucho una vez por minuto', async () => {
    const { clock, data, sessions, open } = setup();
    const token = open('s1');
    await sessions.resolve(token);
    clock.advance(30_000);
    await sessions.resolve(token);
    expect(data.touch).not.toHaveBeenCalled();
    clock.advance(30_000);
    await sessions.resolve(token);
    expect(data.touch).toHaveBeenCalledTimes(1);
    clock.advance(10_000);
    await sessions.resolve(token);
    expect(data.touch).toHaveBeenCalledTimes(1);
  });

  it('vence a las 12 horas sin pedidos y se cierra en la base', async () => {
    const { clock, data, sessions, open } = setup();
    const token = open('s1');
    await sessions.resolve(token);
    clock.advance(12 * 60 * minute);
    expect(await sessions.resolve(token)).toBeUndefined();
    expect(data.close).toHaveBeenCalledWith('s1', clock.now());
    expect(sessions.idOf(token)).toBeUndefined();
  });

  it('vence a las 24 horas de haber entrado aunque se use', async () => {
    const { clock, sessions, open } = setup();
    const token = open('s1');
    for (let hour = 0; hour < 23; hour++) {
      clock.advance(60 * minute);
      expect(await sessions.resolve(token)).toBeDefined();
    }
    clock.advance(60 * minute);
    expect(await sessions.resolve(token)).toBeUndefined();
  });

  it('una recién abierta se recuerda sin buscarla, y olvidarla la saca de la memoria', async () => {
    const { clock, data, sessions } = setup();
    const token = newToken();
    const session = { id: 's2', deviceId: 'd', createdAt: clock.now(), lastSeenAt: clock.now() };
    const other = newToken();
    sessions.remember(token, session);
    sessions.remember(other, { ...session, id: 's3' });
    expect(await sessions.resolve(token)).toBe(session);
    expect(data.findOpen).not.toHaveBeenCalled();
    sessions.forget(['s2']);
    expect(await sessions.resolve(token)).toBeUndefined();
    expect((await sessions.resolve(other))?.id).toBe('s3');
  });
});

describe('la cookie', () => {
  it('es __Host-, HttpOnly, Secure y SameSite=Strict, y se puede leer y borrar', async () => {
    const http = new Hono();
    http.get('/write', (c) => {
      writeSessionCookie(c, 'pase', 24 * 60 * minute);
      return c.text('ok');
    });
    http.get('/read', (c) => c.text(readSessionCookie(c) ?? 'nada'));
    http.get('/clear', (c) => {
      clearSessionCookie(c);
      return c.text('ok');
    });
    const written = (await http.request('/write')).headers.get('Set-Cookie');
    expect(written).toBe(
      '__Host-session=pase; Max-Age=86400; Path=/; HttpOnly; Secure; SameSite=Strict',
    );
    const read = await http.request('/read', { headers: { Cookie: '__Host-session=pase' } });
    expect(await read.text()).toBe('pase');
    expect((await http.request('/clear')).headers.get('Set-Cookie')).toMatch(
      /^__Host-session=; Max-Age=0; Path=\/; Secure/,
    );
  });
});
