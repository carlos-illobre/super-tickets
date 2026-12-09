import { describe, expect, it, vi } from 'vitest';
import {
  asset,
  type Box,
  type Fetch,
  install,
  isActivateMessage,
  kindOf,
  page,
  skeletonOf,
} from './service-worker/index.ts';
import { takeWaitingVersion, type Workers } from './update.ts';

const origin = 'https://app.example';
const html = (...files: string[]) =>
  new Response(`<html>${files.map((file) => `<script src="${file}"></script>`).join('')}</html>`, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });

// Una caché en memoria con la forma de la del navegador.
function memoryBox(): Box & { paths(): string[] } {
  const stored = new Map<string, Response>();
  const path = (request: RequestInfo | URL) =>
    new URL(String(request instanceof Request ? request.url : request), origin).pathname;
  return {
    match: async (request) => stored.get(path(request))?.clone(),
    put: async (request, response) => void stored.set(path(request), response),
    keys: async () => [...stored.keys()].map((key) => new Request(new URL(key, origin))),
    delete: async (request) => stored.delete(path(request as RequestInfo)),
    paths: () => [...stored.keys()].sort(),
  };
}

// La red, con lo que hay publicado; sin nada, sin conexión.
function network(files: Record<string, () => Response>): Fetch & { calls: string[] } {
  const calls: string[] = [];
  const fetcher = async (request: Request | string) => {
    const at = new URL(typeof request === 'string' ? request : request.url, origin).pathname;
    calls.push(at);
    const file = files[at];
    if (!file) throw new TypeError('sin conexión');
    return file();
  };
  return Object.assign(fetcher, { calls });
}

const ok = (text: string) => () => new Response(text);

describe('qué es cada pedido', () => {
  // El navegador no deja armar un pedido de navegación: se le pone la forma a mano.
  const get = (path: string, { mode, destination, method }: Record<string, string> = {}) => {
    const request = new Request(new URL(path, origin), method ? { method } : {});
    if (mode) Object.defineProperty(request, 'mode', { value: mode });
    if (destination) Object.defineProperty(request, 'destination', { value: destination });
    return request;
  };

  it('la página, los archivos con huella, y nada de /api ni de otros sitios', () => {
    expect(kindOf(get('/', { mode: 'navigate', destination: 'document' }), origin)).toBe('page');
    expect(kindOf(get('/frame', { mode: 'navigate', destination: 'iframe' }), origin)).toBe('skip');
    expect(kindOf(get('/assets/main-1.js'), origin)).toBe('asset');
    expect(kindOf(get('/manifest.webmanifest'), origin)).toBe('skip');
    expect(kindOf(get('/api/health'), origin)).toBe('skip');
    expect(kindOf(get('/assets/a.js', { method: 'POST' }), origin)).toBe('skip');
    expect(kindOf(new Request('https://otro.example/assets/a.js'), origin)).toBe('skip');
  });

  it('el armazón es lo que la página carga de /assets', () => {
    expect(
      skeletonOf(
        '<link href="/assets/a.css"><script src="/assets/b.js"></script><link href="/icon.png">',
      ),
    ).toEqual(['/assets/a.css', '/assets/b.js']);
  });
});

describe('al instalar', () => {
  it('guarda la página y su armazón, nada más', async () => {
    const box = memoryBox();
    await install(box, network({ '/': () => html('/assets/a.js'), '/assets/a.js': ok('a') }));
    expect(box.paths()).toEqual(['/', '/assets/a.js']);
  });

  it('si falta un archivo o la respuesta no es una página, no guarda nada', async () => {
    const box = memoryBox();
    const broken = () => new Response('', { status: 404 });
    await install(box, network({ '/': () => html('/assets/a.js'), '/assets/a.js': broken }));
    await install(box, network({ '/': () => new Response('{}') }));
    await install(box, network({ '/': () => new Response(null) }));
    await install(
      box,
      network({
        '/': () => new Response('<p>', { status: 500, headers: { 'content-type': 'text/html' } }),
      }),
    );
    expect(box.paths()).toEqual([]);
  });
});

describe('al abrir la página', () => {
  it('con conexión, la de la red; la guarda después, y si cambió de versión borra la anterior', async () => {
    const box = memoryBox();
    await install(box, network({ '/': () => html('/assets/a.js'), '/assets/a.js': ok('a') }));
    await asset(
      new Request(`${origin}/assets/screen-1.js`),
      box,
      network({ '/assets/screen-1.js': ok('s') }),
    );
    const later: Promise<unknown>[] = [];
    const fresh = network({ '/': () => html('/assets/b.js'), '/assets/b.js': ok('b') });
    const response = await page(new Request(`${origin}/`), box, fresh, (work) => later.push(work));
    expect(await response.text()).toContain('/assets/b.js');
    await Promise.all(later);
    expect(box.paths()).toEqual(['/', '/assets/b.js']);
  });

  it('con la misma versión, lo que se guardó al usarla queda y no se baja de nuevo', async () => {
    const box = memoryBox();
    const files = {
      '/': () => html('/assets/a.js'),
      '/assets/a.js': ok('a'),
      '/assets/s.js': ok('s'),
    };
    await install(box, network(files));
    await asset(new Request(`${origin}/assets/s.js`), box, network(files));
    const again = network(files);
    const later: Promise<unknown>[] = [];
    await page(new Request(`${origin}/`), box, again, (work) => later.push(work));
    await Promise.all(later);
    expect(again.calls).toEqual(['/']);
    expect(box.paths()).toEqual(['/', '/assets/a.js', '/assets/s.js']);
  });

  it('sin conexión, la guardada; sin nada guardado, un error', async () => {
    const box = memoryBox();
    const offline = network({});
    expect((await page(new Request(`${origin}/`), box, offline, vi.fn())).type).toBe('error');
    await install(box, network({ '/': () => html() }));
    expect((await page(new Request(`${origin}/`), box, offline, vi.fn())).status).toBe(200);
  });

  it('una respuesta que no es la página se muestra pero no se guarda', async () => {
    const box = memoryBox();
    const later = vi.fn();
    const response = await page(
      new Request(`${origin}/`),
      box,
      network({ '/': () => new Response('', { status: 502 }) }),
      later,
    );
    expect(response.status).toBe(502);
    expect(later).not.toHaveBeenCalled();
  });

  it('si guardarla falla (el dispositivo sin lugar), la página igual se muestra', async () => {
    const box = { ...memoryBox(), put: () => Promise.reject(new Error('sin lugar')) };
    const later: Promise<unknown>[] = [];
    const fresh = network({ '/': () => html('/assets/a.js'), '/assets/a.js': ok('a') });
    const response = await page(new Request(`${origin}/`), box, fresh, (work) => later.push(work));
    expect(response.status).toBe(200);
    await expect(Promise.all(later)).resolves.toEqual([undefined]);
  });
});

describe('los archivos', () => {
  it('se dan los guardados; los nuevos se bajan y se guardan si llegaron bien', async () => {
    const box = memoryBox();
    const files = network({
      '/assets/a.js': ok('a'),
      '/assets/x.js': () => new Response('', { status: 404 }),
    });
    expect(await (await asset(new Request(`${origin}/assets/a.js`), box, files)).text()).toBe('a');
    expect(await (await asset(new Request(`${origin}/assets/a.js`), box, files)).text()).toBe('a');
    expect(files.calls).toEqual(['/assets/a.js']);
    expect((await asset(new Request(`${origin}/assets/x.js`), box, files)).status).toBe(404);
    expect(box.paths()).toEqual(['/assets/a.js']);
  });
});

describe('la versión nueva', () => {
  const workers = (waiting?: { postMessage: (message: unknown) => void }) => {
    const listeners: (() => void)[] = [];
    const container = {
      getRegistration: async () =>
        waiting === undefined ? undefined : ({ waiting } as unknown as ServiceWorkerRegistration),
      addEventListener: (_: string, listener: () => void) => listeners.push(listener),
    } as unknown as Workers;
    return {
      container,
      takeControl: () => {
        for (const listener of listeners) listener();
      },
    };
  };

  it('si hay una esperando, le pide que tome el lugar y recarga cuando lo toma', async () => {
    const postMessage = vi.fn();
    const reload = vi.fn();
    const { container, takeControl } = workers({ postMessage });
    expect(await takeWaitingVersion(container, reload)).toBe(true);
    expect(isActivateMessage(postMessage.mock.calls[0]?.[0])).toBe(true);
    expect(isActivateMessage('otra cosa')).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    takeControl();
    expect(reload).toHaveBeenCalled();
  });

  it('si no hay ninguna, sigue', async () => {
    expect(await takeWaitingVersion(workers().container, vi.fn())).toBe(false);
    const empty = { getRegistration: async () => ({ waiting: null }), addEventListener: vi.fn() };
    expect(await takeWaitingVersion(empty as unknown as Workers, vi.fn())).toBe(false);
  });
});
