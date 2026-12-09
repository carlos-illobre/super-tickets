// Los intentos de entrar (ADR-012): un tope por minuto por dirección y por dispositivo en las rutas
// que no exigen sesión. Pasado el tope, 429 con cuándo reintentar.
import { fail, type RateLimiter, type Window } from '@carlos-illobre/server-kit';
import type { Context } from 'hono';

export function createAttempts(limiter: RateLimiter, window: Window) {
  // Cuenta un intento para cada clave; si alguna pasó el tope, la respuesta del rechazo.
  return (c: Context, keys: readonly string[]): Response | undefined => {
    const refused = keys
      .map((key) => limiter.hit(`sign-in:${key}`, window))
      .find((hit) => !hit.allowed);
    if (!refused) return undefined;
    c.header('Retry-After', String(Math.ceil(refused.retryAfterMs / 1000)));
    return fail(c, 429, 'too-many-requests');
  };
}
