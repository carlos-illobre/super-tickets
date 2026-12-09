// Lo último que se vio de cada pantalla, en esta sesión de la aplicación: si se corta la conexión, o
// si se vuelve sin conexión a algo que ya se vio, se sigue mostrando. Solo en memoria: nunca queda en
// el dispositivo, y al salir se olvida.
import { useEffect } from 'preact/hooks';

export function createLastSeen() {
  const kept = new Map<string, unknown>();
  // Lo de ahora, si hay; si no, lo último que se vio con esa clave.
  function useLastSeen<T>(key: string, data: T | undefined): T | undefined {
    useEffect(() => {
      if (data !== undefined) kept.set(key, data);
    }, [key, data]);
    return data ?? (kept.get(key) as T | undefined);
  }
  return { useLastSeen, clear: () => kept.clear() };
}
