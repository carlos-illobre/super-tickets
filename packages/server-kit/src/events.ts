// Los eventos dentro del proceso: un módulo reacciona a otro sin conocerlo. Corren dentro de la
// transacción de quien publica, así lo que provocan se guarda junto o nada. Lo que tiene que pasar
// recién después de confirmarla (poner al día una memoria, avisar a una pantalla), el que reacciona
// lo devuelve, y se corre al terminar la transacción; si se deshace, no corre.
import type { Kysely, Transaction } from 'kysely';

export type AfterCommit = () => void;

// Publicar dentro de una transacción abierta con `transaction`.
export type Publish<E> = <K extends keyof E>(name: K, payload: E[K]) => Promise<void>;

type Handler<E, K extends keyof E> = (
  payload: E[K],
  trx: Transaction<unknown>,
) => Promise<undefined | AfterCommit>;

// `E` dice qué eventos hay y qué lleva cada uno: `{ 'purchase-saved': { purchaseId: string } }`.
export function createEvents<E>() {
  const handlers = new Map<keyof E, Handler<E, never>[]>();
  return {
    on<K extends keyof E>(name: K, handler: Handler<E, K>): void {
      handlers.set(name, [...(handlers.get(name) ?? []), handler as Handler<E, never>]);
    },
    async transaction<T>(
      db: Kysely<unknown>,
      work: (trx: Transaction<unknown>, publish: Publish<E>) => Promise<T>,
    ): Promise<T> {
      const after: AfterCommit[] = [];
      const result = await db.transaction().execute((trx) =>
        work(trx, async (name, payload) => {
          for (const handler of handlers.get(name) ?? []) {
            const then = await (handler as Handler<E, typeof name>)(payload, trx);
            if (then) after.push(then);
          }
        }),
      );
      for (const then of after) then();
      return result;
    },
  };
}

export type Events<E> = ReturnType<typeof createEvents<E>>;
