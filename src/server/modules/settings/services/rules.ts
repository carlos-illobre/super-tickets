// Las reglas de los servicios (08 · R7), sin tecnología: cómo se ve una clave, qué cambia al guardar
// y cuándo se puede probar con la contraseña guardada.

// Los últimos cuatro caracteres de una clave (R7.2), solo si es lo bastante larga para que no
// muestren casi toda la clave.
export const minLengthForEnding = 12;
export const secretEnding = (secret: string | undefined): string | null =>
  secret !== undefined && secret.length >= minLengthForEnding ? secret.slice(-4) : null;

// Qué datos cambian y cuáles se borran (R7.6, R7.8): un dato sin mandar queda; `null` borra lo
// guardado, si había; un texto igual al que vale no cambia nada.
export function changesOf<F extends string>(
  next: Partial<Record<F, string | null | undefined>>,
  current: { value(field: F): string | undefined; stored(field: F): boolean },
): { write: Partial<Record<F, string>>; changed: F[]; cleared: F[] } {
  const write: Partial<Record<F, string>> = {};
  const changed: F[] = [];
  const cleared: F[] = [];
  for (const [field, value] of Object.entries(next) as [F, string | null | undefined][]) {
    if (value === null && current.stored(field)) cleared.push(field);
    if (typeof value === 'string' && value !== current.value(field)) {
      write[field] = value;
      changed.push(field);
    }
  }
  return { write, changed, cleared };
}

// La contraseña guardada solo se prueba en su servidor y con su casilla (R7.4, E21).
export const canUseStoredPassword = (
  current: { host: string | undefined; user: string | undefined },
  asked: { host: string; user: string },
): boolean => current.host === asked.host && current.user === asked.user;
