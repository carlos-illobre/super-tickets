// Lo que vale para todos los pedidos de /api, igual para cualquier módulo: la dirección real (la que
// pasa el proxy de confianza), sin guardar respuestas, el tope del cuerpo, el rechazo de lo que no
// viene de la aplicación (sin la versión del contrato, de otro origen o con otro tipo de cuerpo), la
// versión del contrato vieja (426), el límite de pedidos y los errores como `{ error: código }`.
import type { IncomingMessage } from 'node:http';
import { isIP } from 'node:net';
import { type Context, Hono, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { RateLimiter, Window } from './rate-limit.ts';

// Los errores que contesta este paquete; cada aplicación suma los suyos.
export type KitErrorCode =
  | 'bad-request'
  | 'not-found'
  | 'update-required'
  | 'too-many-requests'
  | 'too-large'
  | 'unexpected';

export type HttpVariables = { ipAddress: string };
type Handler = MiddlewareHandler<{ Variables: HttpVariables }>;
export type Http = Hono<{ Variables: HttpVariables }> & {
  // La única excepción a «el cuerpo es JSON con el tope común»: un camino (PUT) que recibe un archivo
  // como cuerpo crudo (`application/octet-stream`) con su propio tope, que la ruta lee como flujo.
  // Lo demás (el origen, la versión del contrato, el límite de pedidos) sigue igual.
  upload(path: string, maxBytes: number, ...handlers: Handler[]): void;
  // Un camino (PUT) que recibe JSON más grande que el tope común, con su propio tope (413
  // `too-large`): por ejemplo, un borrador entero. Lo demás sigue igual.
  largeJson(path: string, maxBytes: number, ...handlers: Handler[]): void;
};

export type HttpOptions = {
  // El origen de la aplicación (`https://…`): los cambios tienen que venir de ahí.
  publicOrigin: string;
  // La cabecera con la versión de los contratos con que se armó la aplicación, y la más vieja que
  // el servidor todavía entiende.
  contract: { header: string; minimum: number };
  bodyLimitBytes: number;
  limiter: RateLimiter;
  // El límite de pedidos y de quién se cuenta (la sesión; sin sesión, la dirección).
  requests: Window;
  limitKey: (c: Context) => string;
  // La dirección del proxy de confianza, el único al que se le cree la cabecera X-Real-IP.
  trustedProxy: string;
  // Lo que no se esperaba, para el registro; nunca con datos del pedido.
  logError?: (error: unknown) => void;
  remoteAddress?: (c: Context) => string | undefined;
};

// Los caminos que no piden nada de la aplicación: los mira el despliegue.
const openPaths = new Set(['/api/health']);

// En el servidor de Node, la dirección de la conexión; fuera de él (las pruebas), ninguna.
const nodeRemoteAddress = (c: Context): string | undefined =>
  (c.env as { incoming?: IncomingMessage } | undefined)?.incoming?.socket.remoteAddress;

export const fail = (c: Context, status: ContentfulStatusCode, error: string, extra = {}) =>
  c.json({ error, ...extra }, status);

// Un rechazo que se decide en el fondo de un camino: se lanza y la plataforma lo contesta.
export class Refused extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;

  constructor(status: ContentfulStatusCode, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

// `/api/x/:id/parts/:position` → una expresión que acepta cualquier valor en cada parámetro.
const pattern = (path: string) =>
  new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+/g, '[^/]+')}$`);

const limitOf = (maxSize: number) =>
  bodyLimit({ maxSize, onError: (c) => fail(c, 413, 'too-large') });

export function createHttp(options: HttpOptions): Http {
  const own: { path: RegExp; limit: MiddlewareHandler; upload: boolean }[] = [];
  const ownOf = (c: Context) =>
    c.req.method === 'PUT' ? own.find((each) => each.path.test(c.req.path)) : undefined;
  const put = (path: string, maxBytes: number, upload: boolean, handlers: Handler[]) => {
    own.push({ path: pattern(path), limit: limitOf(maxBytes), upload });
    http.put(path, ...(handlers as [Handler]));
  };
  const http: Http = Object.assign(new Hono<{ Variables: HttpVariables }>(), {
    upload: (path: string, maxBytes: number, ...handlers: Handler[]) =>
      put(path, maxBytes, true, handlers),
    largeJson: (path: string, maxBytes: number, ...handlers: Handler[]) =>
      put(path, maxBytes, false, handlers),
  });
  const common = bodyLimit({
    maxSize: options.bodyLimitBytes,
    onError: (c) => fail(c, 400, 'bad-request'),
  });
  const limit: MiddlewareHandler = (c, next) => (ownOf(c)?.limit ?? common)(c, next);
  const guarded = guard(options, (c) => ownOf(c)?.upload === true);
  http.use('/api/*', identify(options), noStore, limit, guarded, throttle(options));
  http.notFound((c) => fail(c, 404, 'not-found'));
  http.onError((error, c) => {
    // Un cuerpo que no es JSON es un pedido mal hecho, no una falla: sin traza en el registro.
    if (error instanceof SyntaxError) return fail(c, 400, 'bad-request');
    if (error instanceof Refused) return fail(c, error.status, error.code);
    (options.logError ?? console.error)(error);
    return fail(c, 500, 'unexpected');
  });
  return http;
}

// Salvo que la ruta diga otra cosa: una imagen que nunca cambia se puede guardar.
const noStore: MiddlewareHandler = async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
};

// Una IPv4 que llega por un socket IPv6 viene escrita «::ffff:172.30.0.10».
const plain = (address: string) => address.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/, '');

// La dirección real la resuelve el proxy y la pasa en X-Real-IP; solo se le cree si el pedido viene
// de él y si es una dirección.
function identify({
  trustedProxy,
  remoteAddress = nodeRemoteAddress,
}: HttpOptions): MiddlewareHandler {
  return async (c, next) => {
    const remote = plain(remoteAddress(c) ?? 'desconocida');
    const real = c.req.header('X-Real-IP')?.trim();
    const fromProxy = remote === trustedProxy && real !== undefined && isIP(real) !== 0;
    c.set('ipAddress', fromProxy ? plain(real) : remote);
    await next();
  };
}

// Un cambio (lo que no es GET ni HEAD) tiene que venir de la aplicación y traer JSON (o, en un camino
// de subida, un archivo crudo): así otro sitio no puede mandarlo con un formulario.
const badMutation = (c: Context, publicOrigin: string, upload: boolean): boolean =>
  c.req.method !== 'GET' &&
  c.req.method !== 'HEAD' &&
  (c.req.header('Origin') !== publicOrigin ||
    c.req.header('Content-Type')?.split(';')[0] !==
      (upload ? 'application/octet-stream' : 'application/json'));

function guard(
  { publicOrigin, contract }: HttpOptions,
  isUpload: (c: Context) => boolean,
): MiddlewareHandler {
  return async (c, next) => {
    if (openPaths.has(c.req.path)) return next();
    const version = Number(c.req.header(contract.header) || Number.NaN);
    if (!Number.isInteger(version)) return fail(c, 400, 'bad-request');
    if (version < contract.minimum) return fail(c, 426, 'update-required');
    if (badMutation(c, publicOrigin, isUpload(c))) return fail(c, 400, 'bad-request');
    return next();
  };
}

function throttle({ limiter, requests, limitKey }: HttpOptions): MiddlewareHandler {
  return async (c, next) => {
    const hit = limiter.hit(`requests:${limitKey(c)}`, requests);
    if (hit.allowed) return next();
    c.header('Retry-After', String(Math.ceil(hit.retryAfterMs / 1000)));
    return fail(c, 429, 'too-many-requests');
  };
}

// La salud, sin sesión: la mira el despliegue. Dice la versión y nada más, y falla si `check` falla
// (la base no contesta).
export function addHealth(http: Http, version: string, check: () => Promise<void>): void {
  http.get('/api/health', async (c) => {
    await check();
    return c.json({ ok: true, version });
  });
}

// El cuerpo de un pedido como paso de la ruta: lo valida con su esquema; si no sirve, 400. Lo leído
// queda para la ruta en `of(c)`, con su tipo.
export function readBody<T>(schema: {
  safeParse(raw: unknown): { success: true; data: T } | { success: false };
}) {
  const key = Symbol('body');
  const step: MiddlewareHandler = async (c, next) => {
    const parsed = schema.safeParse(await c.req.json());
    if (!parsed.success) return fail(c, 400, 'bad-request');
    c.set(key as never, parsed.data as never);
    await next();
  };
  return { step, of: (c: Context) => c.get(key as never) as T };
}
