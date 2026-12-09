// El único punto por donde la aplicación habla con su servidor: pone la versión de los contratos,
// valida cada respuesta con su contrato, se entera de si hay conexión sin preguntar nada por su
// cuenta y de cuándo contestó bien por última vez, y avisa si la sesión se cerró o si hace falta la
// versión nueva. Los errores llegan como un código, que cada pantalla convierte en su texto.
import { createStore } from './store.ts';

// Lo que hace falta de un contrato (zod u otro): validar lo que llegó.
export type Schema<T> = {
  safeParse(raw: unknown): { success: true; data: T } | { success: false };
};

// `offline`: no se llegó al servidor; `unexpected`: llegó algo que no cumple el contrato.
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

// `bytes`: un archivo crudo (`application/octet-stream`) en lugar de JSON, para un camino de subida.
export type Call = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  bytes?: Uint8Array;
};

const request = (
  contract: { header: string; version: number },
  path: string,
  { method = 'GET', body, bytes }: Call,
) => {
  const headers: Record<string, string> = { [contract.header]: String(contract.version) };
  if (method === 'GET') return fetch(path, { headers });
  if (bytes !== undefined) {
    headers['Content-Type'] = 'application/octet-stream';
    return fetch(path, { method, headers, body: bytes as BodyInit });
  }
  headers['Content-Type'] = 'application/json';
  return fetch(path, { method, headers, body: JSON.stringify(body ?? {}) });
};

// El cuerpo de la respuesta: `null` si no trae (204); nada si no es JSON.
const read = (response: Response | undefined): Promise<{ error?: unknown } | null | undefined> =>
  response?.status === 204
    ? Promise.resolve(null)
    : (response?.json().catch(() => undefined) ?? Promise.resolve(undefined));

type Status = {
  online: { set(value: boolean): void };
  lastReplyAt: { set(value: Date): void };
  refused(data: { error?: unknown }): ApiResult<never>;
};

// Un archivo (una imagen), crudo: lo mismo que `call`, sin JSON que validar.
async function fetchFile(
  contract: { header: string; version: number },
  path: string,
  status: Status,
): Promise<ApiResult<Blob>> {
  const response = await request(contract, path, {}).catch(() => undefined);
  if (!response) {
    status.online.set(false);
    return { ok: false, error: 'offline' };
  }
  status.online.set(true);
  if (!response.ok) return status.refused((await read(response)) ?? {});
  status.lastReplyAt.set(new Date());
  return { ok: true, data: await response.blob() };
}

export function createApi(contract: { header: string; version: number }) {
  const online = createStore(navigator.onLine);
  const lastReplyAt = createStore<Date | undefined>(undefined);
  const sessionClosed = createStore(false);
  const updateRequired = createStore(false);
  addEventListener('online', () => online.set(true));
  addEventListener('offline', () => online.set(false));

  // Lo que dijo el servidor cuando no salió bien.
  const refused = (data: { error?: unknown }): ApiResult<never> => {
    const error = typeof data.error === 'string' ? data.error : 'unexpected';
    if (error === 'session-closed') sessionClosed.set(true);
    if (error === 'update-required') updateRequired.set(true);
    return { ok: false, error };
  };

  async function call<T>(path: string, schema: Schema<T>, init: Call = {}): Promise<ApiResult<T>> {
    const response = await request(contract, path, init).catch(() => undefined);
    // Sin respuesta, o sin JSON (la página de error de un proxy mientras el servidor se reinicia),
    // es como sin conexión.
    const data = await read(response);
    if (!response || data === undefined) {
      online.set(false);
      return { ok: false, error: 'offline' };
    }
    online.set(true);
    // Un 204 es siempre una respuesta buena: acá `data` es el cuerpo del rechazo.
    if (!response.ok) return refused(data as { error?: unknown });
    const parsed = schema.safeParse(data);
    if (!parsed.success) return { ok: false, error: 'unexpected' };
    lastReplyAt.set(new Date());
    return { ok: true, data: parsed.data };
  }

  const file = (path: string) => fetchFile(contract, path, { online, lastReplyAt, refused });
  return { call, file, online, lastReplyAt, sessionClosed, updateRequired };
}

export type Api = ReturnType<typeof createApi>;
