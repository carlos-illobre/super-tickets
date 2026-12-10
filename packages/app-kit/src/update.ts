// La versión nueva de la aplicación instalada (ADR-005 de Super Tickets): el navegador la baja al
// abrir y la deja esperando, sin cortar lo que se está usando. Al abrir de nuevo, antes de mostrar
// nada, si hay una esperando se activa y la página se recarga con ella: una aplicación instalada en
// el celular casi nunca se cierra del todo, y así la versión nueva llega igual la próxima vez.
import { activateMessage } from './service-worker/index.ts';

export type Workers = Pick<ServiceWorkerContainer, 'getRegistration' | 'addEventListener'>;

// Si hay una versión esperando, le pide que tome el lugar y recarga cuando lo toma. Dice si hay que
// esperar esa recarga.
export async function takeWaitingVersion(workers: Workers, reload: () => void): Promise<boolean> {
  const waiting = (await workers.getRegistration())?.waiting;
  if (!waiting) return false;
  workers.addEventListener('controllerchange', () => reload(), { once: true });
  waiting.postMessage(activateMessage);
  return true;
}
