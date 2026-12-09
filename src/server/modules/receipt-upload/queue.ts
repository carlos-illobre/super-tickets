// La cola de lecturas (ADR-003): hasta `parallel` a la vez, cada una como tarea que el apagado
// espera. Si el servidor se está apagando no empieza ninguna: esos tickets siguen «leyendo» y se
// vuelven a leer al arrancar.
import type { Shutdown } from '@carlos-illobre/server-kit';

export type ReadQueue = { add(id: string): void };

export function createReadQueue(
  tasks: Shutdown,
  parallel: number,
  job: (id: string) => Promise<void>,
): ReadQueue {
  const waiting: string[] = [];
  let running = 0;
  const pump = () => {
    while (running < parallel && waiting.length > 0) {
      const id = waiting.shift() as string;
      running += 1;
      const started = tasks.run(async () => {
        try {
          await job(id);
        } finally {
          running -= 1;
          pump();
        }
      });
      if (!started) {
        running -= 1;
        waiting.length = 0;
      }
    }
  };
  return {
    add(id) {
      waiting.push(id);
      pump();
    },
  };
}
