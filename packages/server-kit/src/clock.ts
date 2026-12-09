// La hora del servidor. Las reglas la reciben de acá, así las pruebas fijan la que quieran.
export type Clock = { now(): Date };

export const systemClock: Clock = { now: () => new Date() };

// Un reloj quieto en un momento, que las pruebas adelantan cuando quieren.
export function fixedClock(at: Date): Clock & { advance(ms: number): void } {
  let now = at.getTime();
  return {
    now: () => new Date(now),
    advance: (ms) => {
      now += ms;
    },
  };
}
