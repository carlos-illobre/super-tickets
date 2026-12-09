// La sesión de cada pedido (modules/README, «Seguridad común»; ADR-012): un paso obligatorio de cada
// ruta que no es de entrar. Quién tiene sesión lo sabe el módulo sign-in, que lo enchufa al
// registrarse; la plataforma no lo conoce. Sin sesión, 401 `session-closed`, y la aplicación muestra
// la pantalla de entrar.
import { fail } from '@carlos-illobre/server-kit';
import type { Context, MiddlewareHandler } from 'hono';

export type RequestSession = { id: string; deviceId: string; method: 'google' | 'passkey' };

type Check = {
  // La sesión abierta del pedido, si tiene.
  of(c: Context): Promise<RequestSession | undefined>;
  // El identificador de la sesión del pedido si ya se conoce, sin consultar la base: con él se
  // cuentan los pedidos por sesión.
  knownId(c: Context): string | undefined;
};

const key = Symbol('session');

export function createSessionGate() {
  let check: Check = { of: async () => undefined, knownId: () => undefined };
  const required: MiddlewareHandler = async (c, next) => {
    const session = await check.of(c);
    if (!session) return fail(c, 401, 'session-closed');
    c.set(key as never, session as never);
    await next();
  };
  return {
    provide(provided: Check): void {
      check = provided;
    },
    required,
    // La sesión del pedido, en una ruta que pasó por `required`.
    of: (c: Context): RequestSession => c.get(key as never) as RequestSession,
    knownId: (c: Context): string | undefined => check.knownId(c),
  };
}

export type SessionGate = ReturnType<typeof createSessionGate>;
