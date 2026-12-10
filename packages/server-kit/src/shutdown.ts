// El apagado ordenado: al recibir la orden (un despliegue, SIGTERM), deja de tomar tareas nuevas y
// espera a que terminen las que están en curso, hasta un tope. Así un despliegue no corta un
// trabajo largo a la mitad (en Super Tickets, la lectura de un ticket, que se paga).
export type Shutdown = {
  // Corre una tarea larga si no se está apagando; si se está apagando, no la empieza y da false.
  run(task: () => Promise<unknown>): boolean;
  readonly closing: boolean;
  // Deja de aceptar tareas y espera las que quedan, como mucho `maxMs`. Dice si terminaron todas.
  drain(maxMs: number): Promise<boolean>;
};

export function createShutdown(): Shutdown {
  const running = new Set<Promise<unknown>>();
  let closing = false;
  return {
    run(task) {
      if (closing) return false;
      // La tarea maneja y anota sus propios errores: acá solo se la espera.
      const done = task()
        .catch(() => undefined)
        .finally(() => running.delete(done));
      running.add(done);
      return true;
    },
    get closing() {
      return closing;
    },
    async drain(maxMs) {
      closing = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const late = new Promise<false>((resolve) => {
        timer = setTimeout(() => resolve(false), maxMs);
      });
      const finished = Promise.all(running).then(() => true as const);
      const result = await Promise.race([finished, late]);
      clearTimeout(timer);
      return result;
    },
  };
}
