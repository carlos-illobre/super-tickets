// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openStream, type StreamEvent } from './sse.ts';

const sse = (text: string, status = 200) =>
  new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(text));
        controller.close();
      },
    }),
    { status },
  );

const flush = () => new Promise((resolve) => setTimeout(resolve, 10));
const base = { onEvent: () => {}, silenceMs: 1000 };

describe('el SSE de la pestaña', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('entrega los eventos que llegan, aunque vengan partidos; el latido no', async () => {
    const events: StreamEvent[] = [];
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('event: code\ndata: {"code":"ab'));
        controller.enqueue(new TextEncoder().encode('c"}\n\nevent: read\ndata: {}\n\n:\n\n'));
      },
    });
    const close = openStream({
      ...base,
      open: async () => new Response(body),
      onEvent: (e) => events.push(e),
    });
    await flush();
    expect(events).toEqual([
      { type: 'code', data: { code: 'abc' } },
      { type: 'read', data: {} },
    ]);
    close();
  });

  it('si se corta, vuelve a abrir como mucho tres veces con espera creciente, y después espera la red', async () => {
    const waits: number[] = [];
    const open = vi.fn(async () => sse('', 500));
    const close = openStream({ ...base, open, wait: async (ms) => void waits.push(ms) });
    await flush();
    expect(open).toHaveBeenCalledTimes(4);
    expect(waits).toEqual([1000, 2000, 4000]);
    dispatchEvent(new Event('online'));
    await flush();
    expect(open).toHaveBeenCalledTimes(8);
    close();
    dispatchEvent(new Event('online'));
    await flush();
    expect(open).toHaveBeenCalledTimes(8);
  });

  it('con la pestaña oculta no vuelve a abrir hasta que se vea', async () => {
    let visibility = 'hidden';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(
      () => visibility as DocumentVisibilityState,
    );
    const open = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    const close = openStream({ ...base, open });
    await flush();
    expect(open).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(open).toHaveBeenCalledTimes(1);
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(open.mock.calls.length).toBeGreaterThan(1);
    close();
  });

  it('cerrar mientras abre no vuelve a abrir', async () => {
    const open = vi.fn(
      (signal: AbortSignal) =>
        new Promise<Response>((_, reject) => {
          signal.addEventListener('abort', () => reject(new Error('cortado')));
        }),
    );
    const close = openStream({ ...base, open, wait: async () => {} });
    close();
    await flush();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('con la espera de verdad también vuelve a abrir', async () => {
    vi.useFakeTimers();
    const open = vi.fn(async () => sse('', 500));
    const close = openStream({ ...base, open });
    await vi.advanceTimersByTimeAsync(1000);
    expect(open.mock.calls.length).toBeGreaterThanOrEqual(2);
    close();
    vi.useRealTimers();
  });

  it('una respuesta sin cuerpo cuenta como un corte', async () => {
    const open = vi
      .fn<() => Promise<Response>>()
      .mockResolvedValueOnce(new Response(null))
      .mockReturnValue(new Promise(() => {}));
    const close = openStream({ ...base, open, wait: async () => {} });
    await flush();
    expect(open).toHaveBeenCalledTimes(2);
    close();
  });

  it('si el servidor lo rechaza no insiste: avisa y no vuelve a abrir', async () => {
    const open = vi.fn(async () => sse('{"error":"unauthenticated"}', 401));
    const refused: number[] = [];
    const close = openStream({ ...base, open, onRefused: (status) => refused.push(status) });
    await flush();
    dispatchEvent(new Event('online'));
    await flush();
    expect(open).toHaveBeenCalledTimes(1);
    expect(refused).toEqual([401]);
    close();
    // Sin quien escuche el rechazo, igual termina.
    const quiet = vi.fn(async () => sse('', 400));
    openStream({ ...base, open: quiet });
    await flush();
    expect(quiet).toHaveBeenCalledTimes(1);
  });

  it('si calla más de lo que aguanta, lo da por cortado y lo vuelve a abrir', async () => {
    let opens = 0;
    const silent = () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(':\n\n'));
          },
        }),
      );
    const close = openStream({
      ...base,
      open: async () => {
        opens += 1;
        return silent();
      },
      wait: async () => {},
      silenceMs: 20,
    });
    await new Promise((resolve) => setTimeout(resolve, 70));
    expect(opens).toBeGreaterThan(1);
    close();
  });
});
