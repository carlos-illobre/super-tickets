// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRealtime } from './client.ts';

const flush = () => new Promise((resolve) => setTimeout(resolve, 10));

// Un servidor que deja el canal abierto y manda lo que la prueba le diga.
function server() {
  const asked: string[] = [];
  let push: (text: string) => void = () => {};
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    asked.push(url);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (text) => controller.enqueue(new TextEncoder().encode(text));
        init.signal?.addEventListener('abort', () => controller.error(new Error('cerrado')));
      },
    });
    return new Response(body);
  });
  return {
    fetch: fetch as unknown as typeof globalThis.fetch,
    asked,
    push: (text: string) => push(text),
  };
}

describe('el canal de la pestaña', () => {
  afterEach(() => vi.restoreAllMocks());

  it('se abre solo mientras se pide un tema, y cada evento va a quien lo pidió', async () => {
    const api = server();
    const realtime = createRealtime({
      path: '/api/realtime',
      fetch: api.fetch,
      headers: () => ({ 'x-version': '1' }),
    });
    expect(realtime.isOpen()).toBe(false);
    const got: unknown[] = [];
    const stop = realtime.want('receipt-upload', (data) => got.push(data));
    await flush();
    expect(realtime.isOpen()).toBe(true);
    expect(api.asked).toEqual(['/api/realtime?topics=receipt-upload']);
    api.push('event: receipt-upload\ndata: {"id":"r1"}\n\nevent: otro\ndata: {}\n\n');
    await flush();
    expect(got).toEqual([{ id: 'r1' }]);
    stop();
    await flush();
    expect(realtime.isOpen()).toBe(false);
  });

  it('pedir el mismo tema dos veces no lo vuelve a abrir; otro tema, sí, con los dos', async () => {
    const api = server();
    const realtime = createRealtime({ path: '/rt', fetch: api.fetch });
    const first = realtime.want('a', () => {});
    const second = realtime.want('a', () => {});
    await flush();
    realtime.want('b', () => {});
    await flush();
    first();
    await flush();
    expect(api.asked).toEqual(['/rt?topics=a', '/rt?topics=a&topics=b']);
    second();
  });

  it('se cierra al ocultarse la pestaña y se abre al volver', async () => {
    let visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
      () => visibility as DocumentVisibilityState,
    );
    const api = server();
    const realtime = createRealtime({ path: '/rt', fetch: api.fetch });
    realtime.want('a', () => {});
    await flush();
    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(realtime.isOpen()).toBe(false);
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(realtime.isOpen()).toBe(true);
    expect(api.asked).toHaveLength(2);
  });

  it('si el servidor lo rechaza, avisa y queda cerrado', async () => {
    const refused: number[] = [];
    const fetch = (async () =>
      new Response(null, { status: 401 })) as unknown as typeof globalThis.fetch;
    const realtime = createRealtime({ path: '/rt', fetch, onRefused: (s) => refused.push(s) });
    realtime.want('a', () => {});
    await flush();
    expect(refused).toEqual([401]);
    expect(realtime.isOpen()).toBe(false);
    const quiet = createRealtime({ path: '/rt', fetch });
    quiet.want('a', () => {});
    await flush();
    expect(quiet.isOpen()).toBe(false);
  });

  it('sin fetch propio usa el del navegador', async () => {
    const api = server();
    vi.stubGlobal('fetch', api.fetch);
    const realtime = createRealtime({ path: '/rt' });
    const stop = realtime.want('a', () => {});
    await flush();
    expect(api.asked).toEqual(['/rt?topics=a']);
    stop();
    vi.unstubAllGlobals();
  });
});
