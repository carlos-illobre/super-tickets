// La dirección, como un valor compartido: el menú la cambia y lo que la muestra se entera. Atrás y
// adelante del navegador funcionan. Qué pantalla corresponde a cada dirección lo decide la aplicación.
import { createStore } from './store.ts';

export function createRouter() {
  const route = createStore(location.pathname);
  const onPop = () => route.set(location.pathname);
  addEventListener('popstate', onPop);
  return {
    route,
    // `replace`: sin dejar el paso en el historial (al salir, «atrás» no vuelve a lo de adentro).
    navigate(path: string, { replace = false } = {}): void {
      if (replace) history.replaceState(null, '', path);
      else history.pushState(null, '', path);
      route.set(location.pathname);
    },
    stop: () => removeEventListener('popstate', onPop),
  };
}

export type Router = ReturnType<typeof createRouter>;
