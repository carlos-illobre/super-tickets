// Lo que se usa una sola vez (ADR-012): el `nonce` de Google y los desafíos de la huella. Se guardan
// con su vencimiento por medio de las consultas de quien usa el paquete, se borran al usarlos o al
// vencer y, como los pide cualquiera sin sesión, hay un tope de vivos: pasado el tope no se da
// ninguno más hasta que venzan.
import { randomBytes } from 'node:crypto';
import type { Clock } from '@carlos-illobre/server-kit';

// `T` es lo que se guarda junto a cada uno (el propósito, el dispositivo).
export type OneUseData<T> = {
  removeExpired(now: Date): Promise<void>;
  countLive(now: Date): Promise<number>;
  insert(value: string, expiresAt: Date, with_: T): Promise<void>;
  // Lo borra y devuelve lo que tenía, si estaba vivo.
  take(value: string, now: Date): Promise<T | undefined>;
};

export function createOneUse<T>(data: OneUseData<T>, clock: Clock, maxLive: number) {
  return {
    // Uno nuevo que vale `ttlMs`, o nada si ya hay `maxLive` vivos.
    async issue(ttlMs: number, with_: T): Promise<string | undefined> {
      const now = clock.now();
      await data.removeExpired(now);
      if ((await data.countLive(now)) >= maxLive) return undefined;
      const value = randomBytes(32).toString('base64url');
      await data.insert(value, new Date(now.getTime() + ttlMs), with_);
      return value;
    },
    take: (value: string): Promise<T | undefined> => data.take(value, clock.now()),
  };
}

export type OneUse<T> = ReturnType<typeof createOneUse<T>>;
