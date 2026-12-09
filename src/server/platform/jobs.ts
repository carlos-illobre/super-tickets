// Las tareas de cada minuto (arquitectura, «jobs»): cada módulo agrega la suya al registrarse (borrar
// lo que quedó sin compras, modules/README «Deshacer»). Corren al arrancar, por si el servidor se
// reinició dentro del minuto, y después cada minuto, una tras otra; la que falla queda en la
// auditoría y no corta las demás. `main.ts` las arranca; las pruebas las corren con `run()`.
import type { Audit } from '@carlos-illobre/audit';

export type Jobs = { add(name: string, run: () => Promise<void>): void };

export function createJobs(audit: Audit, everyMs: number) {
  const all: { name: string; run: () => Promise<void> }[] = [];
  let timer: ReturnType<typeof setInterval> | undefined;
  async function run() {
    for (const job of all) {
      try {
        await job.run();
      } catch {
        audit.record({ type: 'job-failed', data: { name: job.name } });
      }
    }
  }
  return {
    add: (name: string, job: () => Promise<void>) => void all.push({ name, run: job }),
    run,
    start() {
      void run();
      timer = setInterval(() => void run(), everyMs);
      timer.unref();
    },
    stop: () => clearInterval(timer),
  };
}
