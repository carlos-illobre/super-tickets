// Las piezas de la aplicación: el valor compartido, la dirección, la llamada al servidor con su
// contrato y los avisos de a uno.
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApi } from './api.ts';
import { createNotices } from './notices.ts';
import { createRouter } from './router.ts';
import { createStore, useStore } from './store.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('el valor compartido', () => {
  it('avisa solo cuando cambia, y la pantalla que lo mira se dibuja de nuevo', async () => {
    const store = createStore(1);
    const seen: number[] = [];
    const stop = store.subscribe((value) => seen.push(value));
    store.set(1);
    store.set(2);
    stop();
    store.set(3);
    expect(seen).toEqual([2]);
    const Show = () => h('p', null, String(useStore(store)));
    const place = document.createElement('div');
    await act(() => render(h(Show, null), place));
    expect(place.textContent).toBe('3');
    await act(() => store.set(4));
    expect(place.textContent).toBe('4');
    render(null, place);
  });
});

describe('la dirección', () => {
  it('cambia con el menú, con atrás, y puede reemplazar el paso sin dejarlo', () => {
    history.replaceState(null, '', '/');
    const router = createRouter();
    router.navigate('/more');
    expect(router.route.get()).toBe('/more');
    const length = history.length;
    router.navigate('/settings', { replace: true });
    expect(history.length).toBe(length);
    history.replaceState(null, '', '/');
    dispatchEvent(new PopStateEvent('popstate'));
    expect(router.route.get()).toBe('/');
    router.stop();
  });
});

const contract = { header: 'X-Contract-Version', version: 3 };
const schema = {
  safeParse: (raw: unknown) =>
    typeof (raw as { n?: unknown }).n === 'number'
      ? { success: true as const, data: raw as { n: number } }
      : { success: false as const },
};
const reply = (status: number, body: unknown) =>
  vi.fn(async (..._: unknown[]) => new Response(JSON.stringify(body), { status }));

describe('la llamada al servidor', () => {
  it('manda la versión del contrato y, al cambiar algo, JSON; valida lo que vuelve', async () => {
    const api = createApi(contract);
    const fetch = reply(200, { n: 1 });
    vi.stubGlobal('fetch', fetch);
    expect(await api.call('/api/a', schema)).toEqual({ ok: true, data: { n: 1 } });
    expect(fetch).toHaveBeenLastCalledWith('/api/a', { headers: { 'X-Contract-Version': '3' } });
    expect(api.lastReplyAt.get()).toBeInstanceOf(Date);
    await api.call('/api/b', schema, { method: 'POST', body: { x: 1 } });
    expect(fetch).toHaveBeenLastCalledWith('/api/b', {
      method: 'POST',
      headers: { 'X-Contract-Version': '3', 'Content-Type': 'application/json' },
      body: '{"x":1}',
    });
    await api.call('/api/c', schema, { method: 'DELETE' });
    expect(fetch.mock.lastCall?.[1]).toMatchObject({ method: 'DELETE', body: '{}' });
    vi.stubGlobal('fetch', reply(200, { n: 'no' }));
    expect(await api.call('/api/a', schema)).toEqual({ ok: false, error: 'unexpected' });
  });

  it('manda un archivo crudo y acepta una respuesta sin cuerpo (204)', async () => {
    const api = createApi(contract);
    const fetch = vi.fn(async (..._: unknown[]) => new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);
    const nothing = { safeParse: (raw: unknown) => ({ success: true as const, data: raw }) };
    const bytes = new Uint8Array([1, 2]);
    expect(await api.call('/api/f', nothing, { method: 'PUT', bytes })).toEqual({
      ok: true,
      data: null,
    });
    expect(fetch).toHaveBeenLastCalledWith('/api/f', {
      method: 'PUT',
      headers: { 'X-Contract-Version': '3', 'Content-Type': 'application/octet-stream' },
      body: bytes,
    });
  });

  it('sin respuesta o sin JSON es sin conexión, hasta que vuelve', async () => {
    const api = createApi(contract);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')));
    expect(await api.call('/api/a', schema)).toEqual({ ok: false, error: 'offline' });
    expect(api.online.get()).toBe(false);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>502</html>', { status: 502 })),
    );
    expect((await api.call('/api/a', schema)).ok).toBe(false);
    vi.stubGlobal('fetch', reply(200, { n: 1 }));
    await api.call('/api/a', schema);
    expect(api.online.get()).toBe(true);
    dispatchEvent(new Event('offline'));
    expect(api.online.get()).toBe(false);
    dispatchEvent(new Event('online'));
    expect(api.online.get()).toBe(true);
  });

  it('dice el código del rechazo y avisa la sesión cerrada y la versión vieja', async () => {
    const api = createApi(contract);
    vi.stubGlobal('fetch', reply(403, { error: 'not-allowed' }));
    expect(await api.call('/api/a', schema)).toEqual({ ok: false, error: 'not-allowed' });
    vi.stubGlobal('fetch', reply(500, { nada: true }));
    expect(await api.call('/api/a', schema)).toEqual({ ok: false, error: 'unexpected' });
    vi.stubGlobal('fetch', reply(401, { error: 'session-closed' }));
    await api.call('/api/a', schema);
    expect(api.sessionClosed.get()).toBe(true);
    vi.stubGlobal('fetch', reply(426, { error: 'update-required' }));
    await api.call('/api/a', schema);
    expect(api.updateRequired.get()).toBe(true);
  });

  it('trae un archivo crudo, con la versión del contrato; sin respuesta o rechazado, dice por qué', async () => {
    const api = createApi(contract);
    const fetch = vi.fn(async (..._: unknown[]) => new Response(new Uint8Array([1, 2])));
    vi.stubGlobal('fetch', fetch);
    const result = await api.file('/api/copia');
    expect(fetch).toHaveBeenLastCalledWith('/api/copia', {
      headers: { 'X-Contract-Version': '3' },
    });
    expect(result.ok && new Uint8Array(await result.data.arrayBuffer())).toEqual(
      new Uint8Array([1, 2]),
    );
    vi.stubGlobal('fetch', reply(404, { error: 'not-found' }));
    expect(await api.file('/api/copia')).toEqual({ ok: false, error: 'not-found' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>', { status: 502 })),
    );
    expect(await api.file('/api/copia')).toEqual({ ok: false, error: 'unexpected' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')));
    expect(await api.file('/api/copia')).toEqual({ ok: false, error: 'offline' });
    expect(api.online.get()).toBe(false);
  });
});

describe('los avisos', () => {
  it('uno a la vez, que se va solo; con «Deshacer», tocarlo lo cierra y hace lo suyo', () => {
    vi.useFakeTimers();
    const notices = createNotices(5000);
    notices.notify('Guardado');
    expect(notices.current.get()).toMatchObject({ id: 1, text: 'Guardado', ms: 5000 });
    const undo = vi.fn();
    notices.notify('Se quitó', { label: 'Deshacer', run: undo }, 8000);
    expect(notices.current.get()).toMatchObject({ id: 2, text: 'Se quitó', ms: 8000 });
    vi.advanceTimersByTime(5000);
    expect(notices.current.get()?.id).toBe(2);
    notices.act();
    expect(undo).toHaveBeenCalledOnce();
    expect(notices.current.get()).toBeUndefined();
    notices.act();
    notices.notify('Otro');
    vi.advanceTimersByTime(5000);
    expect(notices.current.get()).toBeUndefined();
    notices.notify('Otro más');
    notices.close();
    expect(notices.current.get()).toBeUndefined();
  });

  it('puede llevar algo más para la vista', () => {
    const notices = createNotices<{ mark: string }>(5000);
    notices.notify('Guardada', undefined, 8000, { mark: 'D' });
    expect(notices.current.get()).toMatchObject({ text: 'Guardada', extra: { mark: 'D' } });
  });
});
