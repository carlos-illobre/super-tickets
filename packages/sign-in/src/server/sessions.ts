// Las sesiones opacas (ADR-012 de Super Tickets; ADR-015 de Ferrebress): un pase de 32 bytes al azar
// que viaja en la cookie y del que la base guarda solo su huella (SHA-256). Las sesiones ya vistas
// quedan en la memoria del servidor, así comprobar un pedido no consulta la base, y su último uso se
// escribe como mucho una vez por `touchEveryMs`. Vencen por falta de uso (`idleMs`) y por tiempo
// desde que se entró (`maxMs`), aunque se sigan usando.
import { createHash, randomBytes } from 'node:crypto';
import type { Clock } from '@carlos-illobre/server-kit';

export type SessionLimits = { idleMs: number; maxMs: number; touchEveryMs: number };

// Lo mínimo que tiene una sesión; quien usa el paquete le suma lo suyo.
export type Session = { id: string; deviceId: string; createdAt: Date; lastSeenAt: Date };

// Las consultas de quien usa el paquete: buscar una sesión abierta por la huella del pase, anotar su
// último uso y cerrarla.
export type SessionData<S extends Session> = {
  findOpen(tokenHash: Uint8Array): Promise<S | undefined>;
  touch(id: string, at: Date): Promise<void>;
  close(id: string, at: Date): Promise<void>;
};

export const newToken = (): string => randomBytes(32).toString('base64url');

export const tokenHash = (token: string): Uint8Array => createHash('sha256').update(token).digest();

const keyOf = (token: string) => Buffer.from(tokenHash(token)).toString('hex');

// Si la sesión ya venció a esta hora.
export const isExpired = (session: Session, now: Date, limits: SessionLimits): boolean =>
  now.getTime() - session.createdAt.getTime() >= limits.maxMs ||
  now.getTime() - session.lastSeenAt.getTime() >= limits.idleMs;

export function createSessions<S extends Session>(
  data: SessionData<S>,
  clock: Clock,
  limits: SessionLimits,
) {
  const known = new Map<string, S>();
  // Cuándo se escribió por última vez el último uso de cada sesión.
  const written = new Map<string, number>();

  const forget = (ids: readonly string[]) => {
    for (const [key, session] of known) if (ids.includes(session.id)) known.delete(key);
    for (const id of ids) written.delete(id);
  };

  const touch = async (session: S, now: Date) => {
    session.lastSeenAt = now;
    const last = written.get(session.id) ?? session.createdAt.getTime();
    if (now.getTime() - last < limits.touchEveryMs) return;
    written.set(session.id, now.getTime());
    await data.touch(session.id, now);
  };

  return {
    // La sesión abierta de ese pase, si hay; anota el uso. Una vencida se cierra en la base.
    async resolve(token: string): Promise<S | undefined> {
      const key = keyOf(token);
      const session = known.get(key) ?? (await data.findOpen(tokenHash(token)));
      if (!session) return undefined;
      const now = clock.now();
      if (isExpired(session, now, limits)) {
        forget([session.id]);
        await data.close(session.id, now);
        return undefined;
      }
      known.set(key, session);
      await touch(session, now);
      return session;
    },
    // Una sesión recién abierta, para no buscarla en la base en el próximo pedido.
    remember(token: string, session: S): void {
      known.set(keyOf(token), session);
      written.set(session.id, session.createdAt.getTime());
    },
    // Lo que se cerró en la base deja de valer en la memoria.
    forget,
    // El identificador de la sesión de ese pase, si ya está en memoria (sin consultar la base): sirve
    // para contar los pedidos por sesión.
    idOf: (token: string): string | undefined => known.get(keyOf(token))?.id,
  };
}

export type Sessions<S extends Session> = ReturnType<typeof createSessions<S>>;
