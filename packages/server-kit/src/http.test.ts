import { describe, expect, it, vi } from 'vitest';
import { fixedClock } from './clock.ts';
import { addHealth, createHttp, type HttpOptions, Refused, readBody } from './http.ts';
import { createRateLimiter } from './rate-limit.ts';

const origin = 'https://app.example';

function server(overrides: Partial<HttpOptions> = {}) {
  const logError = vi.fn();
  const http = createHttp({
    publicOrigin: origin,
    contract: { header: 'X-Contract-Version', minimum: 2 },
    bodyLimitBytes: 64,
    limiter: createRateLimiter(fixedClock(new Date('2026-12-08T12:00:00Z'))),
    requests: { max: 3, windowMs: 60_000 },
    limitKey: (c) => c.get('ipAddress'),
    trustedProxy: '172.30.0.10',
    logError,
    ...overrides,
  });
  const body = readBody({
    safeParse: (raw: unknown) =>
      typeof raw === 'object' && raw !== null && 'name' in raw
        ? { success: true as const, data: raw as { name: string } }
        : { success: false as const },
  });
  http.get('/api/where', (c) => c.json({ ip: c.get('ipAddress') }));
  http.post('/api/names', body.step, (c) => c.json({ hello: body.of(c).name }));
  http.get('/api/refused', () => {
    throw new Refused(409, 'stale');
  });
  http.get('/api/broken', () => {
    throw new Error('se rompió');
  });
  http.upload('/api/files/:id', 100, async (c) =>
    c.json({ id: c.req.param('id'), size: (await c.req.arrayBuffer()).byteLength }),
  );
  http.largeJson('/api/drafts/:id', 200, body.step, async (c) =>
    c.json({ hello: body.of(c).name }),
  );
  addHealth(http, 'abc123', async () => undefined);
  return { http, logError };
}

const app = { 'X-Contract-Version': '2' };
const change = { ...app, Origin: origin, 'Content-Type': 'application/json; charset=utf-8' };

describe('los pedidos de la aplicación', () => {
  it('pasan con la versión del contrato, sin guardarse en ninguna caché', async () => {
    const { http } = server();
    const response = await http.request('/api/where', { headers: app });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('una ruta puede decir que lo suyo se guarda, como una imagen que nunca cambia', async () => {
    const { http } = server();
    http.get('/api/forever', (c) =>
      c.body('x', 200, { 'Cache-Control': 'private, max-age=31536000, immutable' }),
    );
    const response = await http.request('/api/forever', { headers: app });
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=31536000, immutable');
  });

  it('sin la versión del contrato no vienen de la aplicación; con una vieja, 426', async () => {
    const { http } = server();
    expect((await http.request('/api/where')).status).toBe(400);
    const old = await http.request('/api/where', { headers: { 'X-Contract-Version': '1' } });
    expect(old.status).toBe(426);
    expect(await old.json()).toEqual({ error: 'update-required' });
  });

  it('un cambio exige el origen de la aplicación y un cuerpo JSON', async () => {
    const { http } = server();
    const send = (headers: Record<string, string>, body = '{"name":"Ana"}') =>
      http.request('/api/names', { method: 'POST', headers, body });
    const ok = await send(change);
    expect(await ok.json()).toEqual({ hello: 'Ana' });
    expect((await send({ ...change, Origin: 'https://otro.example' })).status).toBe(400);
    expect((await send({ ...app, Origin: origin })).status).toBe(400);
    expect((await send({ ...change, 'Content-Type': 'text/plain' })).status).toBe(400);
  });

  it('un cuerpo que no cumple, que no es JSON o que pasa el tope es un pedido mal hecho', async () => {
    const { http, logError } = server();
    const send = (body: string) =>
      http.request('/api/names', { method: 'POST', headers: change, body });
    expect(await (await send('{"otro":1}')).json()).toEqual({ error: 'bad-request' });
    expect((await send('{no es json')).status).toBe(400);
    expect((await send(JSON.stringify({ name: 'x'.repeat(100) }))).status).toBe(400);
    expect(logError).not.toHaveBeenCalled();
  });

  it('lo que no existe es 404; un rechazo, su código; lo inesperado, 500 sin detalles', async () => {
    const { http, logError } = server();
    expect(await (await http.request('/api/nada', { headers: app })).json()).toEqual({
      error: 'not-found',
    });
    const refused = await http.request('/api/refused', { headers: app });
    expect([refused.status, await refused.json()]).toEqual([409, { error: 'stale' }]);
    const broken = await http.request('/api/broken', { headers: app });
    expect([broken.status, await broken.json()]).toEqual([500, { error: 'unexpected' }]);
    expect(logError).toHaveBeenCalledWith(new Error('se rompió'));
  });

  it('un camino de subida recibe un archivo crudo con su propio tope', async () => {
    const { http } = server();
    const file = { ...app, Origin: origin, 'Content-Type': 'application/octet-stream' };
    const put = (headers: Record<string, string>, size: number, path = '/api/files/7') =>
      http.request(path, { method: 'PUT', headers, body: new Uint8Array(size) });
    const ok = await put(file, 100);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ id: '7', size: 100 });
    const big = await put(file, 101);
    expect(big.status).toBe(413);
    expect(await big.json()).toEqual({ error: 'too-large' });
    expect((await put({ ...file, 'Content-Type': 'application/json' }, 10)).status).toBe(400);
    expect((await put({ ...file, Origin: 'https://otro.example' }, 10)).status).toBe(400);
    // Solo en su camino y con PUT: en otro, un cuerpo crudo sigue siendo un pedido mal hecho.
    expect((await put(file, 10, '/api/names')).status).toBe(400);
    const post = await http.request('/api/files/7', { method: 'POST', headers: file, body: 'x' });
    expect(post.status).toBe(400);
  });

  it('pasado el límite de pedidos, 429 con cuándo reintentar', async () => {
    const { http } = server();
    for (let i = 0; i < 3; i++) await http.request('/api/where', { headers: app });
    const response = await http.request('/api/where', { headers: app });
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(await response.json()).toEqual({ error: 'too-many-requests' });
  });

  it('sin quién registrar lo inesperado, va a la consola', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { http } = server({ logError: undefined as never });
    expect((await http.request('/api/broken', { headers: app })).status).toBe(500);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('la dirección real', () => {
  const where = async (remote: string | undefined, realIp?: string) => {
    const { http } = server({ remoteAddress: () => remote });
    const headers = { ...app, ...(realIp && { 'X-Real-IP': realIp }) };
    return ((await (await http.request('/api/where', { headers })).json()) as { ip: string }).ip;
  };

  it('solo se le cree al proxy de confianza, y solo si es una dirección', async () => {
    expect(await where('::ffff:172.30.0.10', ' 200.1.2.3 ')).toBe('200.1.2.3');
    expect(await where('172.30.0.10', '::ffff:200.1.2.3')).toBe('200.1.2.3');
    expect(await where('172.30.0.10', 'cualquiera')).toBe('172.30.0.10');
    expect(await where('172.30.0.10')).toBe('172.30.0.10');
    expect(await where('10.0.0.5', '200.1.2.3')).toBe('10.0.0.5');
    expect(await where(undefined)).toBe('desconocida');
  });

  it('en el servidor de Node, la de la conexión', async () => {
    const { http } = server({ remoteAddress: undefined as never });
    const env = { incoming: { socket: { remoteAddress: '10.0.0.7' } } };
    const response = await http.request('/api/where', { headers: app }, env);
    expect(await response.json()).toEqual({ ip: '10.0.0.7' });
  });
});

describe('la salud', () => {
  it('no pide nada de la aplicación y dice solo la versión', async () => {
    const { http } = server();
    const response = await http.request('/api/health');
    expect(await response.json()).toEqual({ ok: true, version: 'abc123' });
  });
});

describe('un camino con JSON más grande', () => {
  const put = (http: ReturnType<typeof server>['http'], name: string, headers = change) =>
    http.request('/api/drafts/1', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ name }),
    });

  it('acepta JSON más grande que el tope común, hasta el suyo', async () => {
    const { http } = server();
    const response = await put(http, 'x'.repeat(150));
    expect(response.status).toBe(200);
    expect(await put(http, 'x'.repeat(250))).toMatchObject({ status: 413 });
  });

  it('sigue pidiendo JSON y el origen de la aplicación', async () => {
    const { http } = server();
    const raw = { ...change, 'Content-Type': 'application/octet-stream' };
    expect((await put(http, 'x', raw)).status).toBe(400);
  });
});
