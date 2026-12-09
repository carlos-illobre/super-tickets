// Lo que se baja recién al usarlo (una pantalla), así no pesa en el arranque. Si no se puede bajar
// habiendo red, es una versión vieja después de un despliegue: se pide la nueva; sin red, `useLazy` da
// 'offline', para que la pantalla lo diga.
import { useEffect, useState } from 'preact/hooks';

export function createLazy(updateRequired: { set(value: boolean): void }) {
  return function useLazy<T>(load: () => Promise<T>): T | 'offline' | undefined {
    const [loaded, setLoaded] = useState<{ module: T } | 'offline'>();
    useEffect(() => {
      load().then(
        (module) => setLoaded({ module }),
        () => {
          if (navigator.onLine) updateRequired.set(true);
          else setLoaded('offline');
        },
      );
    }, []);
    return loaded === 'offline' ? loaded : loaded?.module;
  };
}
