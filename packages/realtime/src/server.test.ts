import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import * as z from 'zod/mini';
import { createChannel } from './channel.ts';
import { createHub, openChannel } from './server.ts';

const shape = z.object({ id: z.string() });

// Un SSE de mentira: lo que se escribió, y si se cerró.
function sink(fail = false) {
  const written: string[] = [];
  let closed = false;
  return {
    written,
    closed: () => closed,
    sink: {
      write: async (text: string) => {
        if (fail) throw new Error('cortado');
        written.push(text);
      },
      close: () => {
        closed = true;
      },
    },
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('la central del servidor', () => {
  it('entrega lo publicado a quienes escuchan el tema, con su forma', async () => {
    const hub = createHub({ maxPendingBytes: 1000 });
    hub.topic('ticket', shape);
    const a = sink();
    const b = sink();
    hub.open('s1', new Set(['ticket']), a.sink);
    hub.open('s1', new Set(['otro']), b.sink);
    expect(hub.publish('ticket', { id: 'r1', extra: 1 })).toBe(1);
    hub.beat();
    await flush();
    expect(a.written).toEqual(['event: ticket\ndata: {"id":"r1"}\n\n', ':\n\n']);
    expect(b.written).toEqual([':\n\n']);
    expect(() => hub.publish('ticket', { id: 1 })).toThrow('sin su forma');
    expect(() => hub.publish('nada', {})).toThrow('no está declarado');
    expect(() => hub.topic('ticket', shape)).toThrow('ya está declarado');
  });

  it('cierra los canales de una sesión, o todos, avisando el motivo', async () => {
    const hub = createHub({ maxPendingBytes: 1000 });
    const mine = sink();
    const other = sink();
    const channel = hub.open('s1', new Set(), mine.sink);
    hub.open('s2', new Set(), other.sink);
    const reasons: string[] = [];
    channel.onClose((reason) => reasons.push(reason));
    hub.close('session-ended', 's1');
    channel.close('server');
    expect(channel.isClosed()).toBe(true);
    expect(reasons).toEqual(['session-ended']);
    expect(hub.channels.size).toBe(1);
    hub.close('server');
    await flush();
    expect(mine.written).toEqual(['event: closed\ndata: {"reason":"session-ended"}\n\n']);
    expect(other.closed()).toBe(true);
    expect(hub.channels.size).toBe(0);
  });

  it('un celular que no lee no llena la memoria; uno que se cortó, se cierra', async () => {
    const slow = sink();
    const channel = createChannel(
      'c',
      's',
      new Set(),
      { ...slow.sink, write: () => new Promise(() => {}) },
      10,
    );
    channel.send('x', 'mucho texto');
    expect(channel.isClosed()).toBe(true);
    channel.beat();
    // Cerrado a mano, el aviso que no salió no lo vuelve a cerrar.
    const late = createChannel('e', 's', new Set(), sink(true).sink, 1000);
    const reasons: string[] = [];
    late.onClose((reason) => reasons.push(reason));
    late.close('server');
    await flush();
    expect(reasons).toEqual(['server']);
    const cut = sink(true);
    const broken = createChannel('d', 's', new Set(), cut.sink, 1000);
    broken.beat();
    await flush();
    expect(broken.isClosed()).toBe(true);
  });
});

describe('la ruta del canal', () => {
  const app = (hub: ReturnType<typeof createHub>) =>
    new Hono().get('/rt', (c) => openChannel(hub, c, 's1'));

  it('abre el SSE con los temas declarados y saluda con el identificador', async () => {
    const hub = createHub({ maxPendingBytes: 1000 });
    hub.topic('ticket', shape);
    const response = await app(hub).request('/rt?topics=ticket');
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    const reader = (response.body as ReadableStream<Uint8Array>).getReader();
    const hello = new TextDecoder().decode((await reader.read()).value);
    expect(hello).toMatch(/^event: hello\ndata: \{"channel":"[\w-]{22}"\}/);
    hub.publish('ticket', { id: 'r1' });
    expect(new TextDecoder().decode((await reader.read()).value)).toContain('"id":"r1"');
    await reader.cancel();
    await flush();
    expect(hub.channels.size).toBe(0);
  });

  it('sin temas, o con uno que no existe, 400', async () => {
    const hub = createHub({ maxPendingBytes: 1000 });
    hub.topic('ticket', shape);
    expect((await app(hub).request('/rt')).status).toBe(400);
    expect((await app(hub).request('/rt?topics=ticket&topics=otro')).status).toBe(400);
  });
});
