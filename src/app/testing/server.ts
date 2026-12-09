// Un servidor de prueba para la aplicación (ADR-006): cada ruta contesta lo que la prueba diga, y se
// anota qué se pidió. Una ruta que la prueba no dio contesta un error que se ve en la prueba; sin
// conexión, ningún pedido llega.
import { vi } from 'vitest';

export type Reply = [status: number, body: unknown];
// `offline`: el pedido no llega (se cortó la conexión en ese momento).
// Una respuesta armada entera (el canal en tiempo real, que no es JSON), o una que llega cuando la
// prueba quiere (un pedido en vuelo).
type Answer = Reply | 'offline' | Response;
export type Route = Reply | 'offline' | ((body: unknown) => Answer | Promise<Answer>);
export type Routes = Record<string, Route>;

// Lo que contesta el servidor de verdad al entrar, salvo lo que la prueba cambie.
export const signInRoutes = (): Routes => ({
  'POST /api/sign-in/start': [200, { passkey: null }],
  'POST /api/sign-in/google-nonce': [200, { nonce: 'nonce-1', clientId: 'cliente' }],
  'POST /api/sign-in/google': [200, { offerPasskey: false }],
  'POST /api/sign-in/sign-out': [200, { ok: true }],
  'GET /api/home': [
    200,
    {
      today: '2026-12-08',
      monthlySpending: null,
      hasPurchases: false,
      receiptsAddress: null,
      pending: { receipts: [], notices: [] },
    },
  ],
});

// Las fotos van crudas; lo demás, en JSON.
const bodyOf = (body: RequestInit['body']) =>
  body === undefined || body instanceof Uint8Array ? body : JSON.parse(String(body));

const replyOf = (answer: Route | undefined, route: string, body: unknown) =>
  typeof answer === 'function'
    ? answer(body)
    : (answer ?? ([500, { error: `sin ruta de prueba: ${route}` }] as Reply));

export function fakeServer(routes: Routes = {}) {
  const all: Routes = { ...signInRoutes(), ...routes };
  const calls: { route: string; body: unknown }[] = [];
  let online = true;
  vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
    const route = `${init.method ?? 'GET'} ${path}`;
    const body = bodyOf(init.body);
    if (!online) throw new TypeError('Failed to fetch');
    calls.push({ route, body });
    const result = await replyOf(all[route], route, body);
    if (result === 'offline') throw new TypeError('Failed to fetch');
    if (result instanceof Response) return result;
    const [status, reply] = result;
    return new Response(status === 204 ? null : JSON.stringify(reply), { status });
  });
  return {
    calls,
    // Las rutas pedidas, en orden.
    asked: () => calls.map(({ route }) => route),
    set(route: string, answer: Route) {
      all[route] = answer;
    },
    goOffline() {
      online = false;
      dispatchEvent(new Event('offline'));
    },
    goOnline() {
      online = true;
      dispatchEvent(new Event('online'));
    },
  };
}

// El canal en tiempo real de prueba: queda abierto y manda lo que la prueba diga. Cada apertura es
// un canal nuevo; `send` escribe en el último.
export function fakeChannel() {
  // Lo escribe cada apertura; `send` va después de abrir.
  let push = undefined as unknown as (text: string) => void;
  let opened = 0;
  const route = (): Response => {
    opened += 1;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (text) => controller.enqueue(new TextEncoder().encode(text));
      },
    });
    return new Response(body, { headers: { 'Content-Type': 'text/event-stream' } });
  };
  return {
    route,
    opened: () => opened,
    send: (event: string, data: unknown) =>
      push(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
  };
}

export type FakeServer = ReturnType<typeof fakeServer>;
