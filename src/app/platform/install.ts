// El service worker de la aplicación instalable (ADR-005): al abrir, si hay una versión nueva
// esperando, la toma y recarga antes de mostrar nada (00 · R1.5); si no, registra el service worker,
// con lo que el navegador mira si hay una versión nueva y la deja esperando para la próxima vez. Si el
// navegador no lo permite, la aplicación anda igual, sin instalarse.
import { takeWaitingVersion } from '@carlos-illobre/app-kit/update';

type Workers = Pick<ServiceWorkerContainer, 'getRegistration' | 'addEventListener' | 'register'>;

// Dice si la página se va a recargar con la versión nueva: entonces no hay que mostrar nada.
export async function startWorker(
  workers: Workers | undefined,
  reload: () => void,
): Promise<boolean> {
  if (!workers) return false;
  if (await takeWaitingVersion(workers, reload)) return true;
  // Como módulo: el armado le comparte código con la aplicación.
  await workers.register('/sw.js', { type: 'module' }).catch(() => undefined);
  return false;
}
