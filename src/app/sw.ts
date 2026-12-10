// El service worker (ADR-005): conecta los eventos del navegador con lo que decide
// @carlos-illobre/app-kit/service-worker, que tiene las pruebas. Se arma aparte, como /sw.js, sin
// huella en el nombre, para que su dirección no cambie. Una versión nueva espera sin tomar el lugar
// hasta que la aplicación, al abrirse, se lo pide (platform/install.ts).
import {
  asset,
  install,
  isActivateMessage,
  kindOf,
  page,
} from '@carlos-illobre/app-kit/service-worker';

type LifeEvent = Event & { waitUntil(work: Promise<unknown>): void };
type FetchEvent = LifeEvent & { request: Request; respondWith(response: Promise<Response>): void };
type Worker = {
  location: Location;
  skipWaiting(): Promise<void>;
  clients: { claim(): Promise<void> };
  addEventListener(type: 'install' | 'activate', listener: (event: LifeEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
};

const worker = self as unknown as Worker;
const box = () => caches.open('super-tickets');
const fetcher = (request: Request | string) => fetch(request);

worker.addEventListener('install', (event) => {
  event.waitUntil(box().then((opened) => install(opened, fetcher)));
});

worker.addEventListener('message', (event) => {
  if (isActivateMessage(event.data)) void worker.skipWaiting();
});

worker.addEventListener('activate', (event) => event.waitUntil(worker.clients.claim()));

worker.addEventListener('fetch', (event) => {
  const kind = kindOf(event.request, worker.location.origin);
  if (kind === 'skip') return;
  const later = (work: Promise<unknown>) => event.waitUntil(work);
  event.respondWith(
    box().then((opened) =>
      kind === 'page'
        ? page(event.request, opened, fetcher, later)
        : asset(event.request, opened, fetcher),
    ),
  );
});
