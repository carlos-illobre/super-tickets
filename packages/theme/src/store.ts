// El tema de la aplicación mientras está abierta: el actual, elegir uno (que queda guardado en el
// dispositivo y se aplica enseguida) y avisar a quien lo muestra, así todos los selectores se
// mueven juntos. Mientras no se eligió nada, sigue los cambios del sistema.
import type { Theme, ThemeOptions } from './options.ts';

export type ThemeStore = {
  current(): Theme;
  choose(theme: Theme): void;
  subscribe(listener: (theme: Theme) => void): () => void;
};

export function createThemeStore(options: ThemeOptions): ThemeStore {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const listeners = new Set<(theme: Theme) => void>();
  let theme: Theme = root.getAttribute(options.attribute) === 'dark' ? 'dark' : 'light';

  const apply = (next: Theme) => {
    theme = next;
    root.setAttribute(options.attribute, next);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', options.colors[next]);
    for (const listener of listeners) listener(next);
  };
  const chosen = () => {
    try {
      return window.localStorage.getItem(options.key) !== null;
    } catch {
      return false;
    }
  };
  system.addEventListener('change', (event) => {
    if (!chosen()) apply(event.matches ? 'dark' : 'light');
  });

  return {
    current: () => theme,
    choose(next) {
      try {
        window.localStorage.setItem(options.key, next);
      } catch {
        // Sin almacenamiento: vale mientras la aplicación está abierta.
      }
      apply(next);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
