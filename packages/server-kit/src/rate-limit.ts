// Cuenta pedidos por clave en ventanas fijas, en memoria: alcanza con un solo proceso del servidor.
// Con muchas claves barre las vencidas, pero como mucho una vez por `sweepEveryMs`: barrer en cada
// clave nueva dejaría que claves inventadas frenen el servidor.
import type { Clock } from './clock.ts';

export type Window = { max: number; windowMs: number };
export type Hit = { allowed: boolean; retryAfterMs: number };
export type Sweep = { above: number; everyMs: number };

export function createRateLimiter(clock: Clock, sweep: Sweep = { above: 10_000, everyMs: 60_000 }) {
  const windows = new Map<string, { start: number; count: number; windowMs: number }>();
  let sweptAt = Number.NEGATIVE_INFINITY;

  const sweepOld = (now: number) => {
    if (windows.size < sweep.above || now - sweptAt < sweep.everyMs) return;
    sweptAt = now;
    for (const [key, entry] of windows)
      if (now - entry.start >= entry.windowMs) windows.delete(key);
  };

  return {
    hit(key: string, { max, windowMs }: Window): Hit {
      const now = clock.now().getTime();
      const current = windows.get(key);
      if (current && now - current.start < windowMs) {
        current.count += 1;
        const allowed = current.count <= max;
        return { allowed, retryAfterMs: allowed ? 0 : current.start + windowMs - now };
      }
      sweepOld(now);
      windows.set(key, { start: now, count: 1, windowMs });
      return { allowed: max >= 1, retryAfterMs: 0 };
    },
    // Cuántas claves recuerda: para las pruebas del barrido.
    size: () => windows.size,
  };
}

export type RateLimiter = ReturnType<typeof createRateLimiter>;
