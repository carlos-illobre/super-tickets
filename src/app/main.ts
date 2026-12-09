// Arranca la aplicación (ADR-005): si hay una versión nueva esperando, la toma y recarga antes de
// mostrar nada; si no, monta la vista. En desarrollo no hay service worker. Queda fuera de la
// cobertura (ADR-006): lo que decide está en platform/install.ts.
import { h, render } from 'preact';
import { startWorker } from './platform/install.ts';
import { StandardApp } from './views/standard/index.tsx';

const workers = import.meta.env.PROD ? navigator.serviceWorker : undefined;
if (!(await startWorker(workers, () => location.reload())))
  render(h(StandardApp, null), document.getElementById('app') as HTMLElement);
