// El tema antes de pintar: un script chico que la página carga sin `defer`, en el <head> y antes de
// los estilos, así nunca se ve un instante con el tema equivocado. Lee la elección guardada o, si no
// hay, la del sistema, y la pone en <html>. Va en un archivo aparte, no en línea: la política de
// contenido no deja correr código en la página (ADR-014 de Super Tickets).
import type { ThemeOptions } from './options.ts';

// Se escribe como texto con toString(): no puede usar nada de afuera de su cuerpo.
export function bootTheme(options: ThemeOptions): void {
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(options.key);
  } catch {
    // Sin almacenamiento (navegación privada estricta): vale el del sistema.
  }
  const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = saved === 'light' || saved === 'dark' ? saved : system;
  document.documentElement.setAttribute(options.attribute, theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', options.colors[theme]);
}

// El texto del script, listo para servirlo como archivo (`theme-boot.js`).
export const bootScript = (options: ThemeOptions): string =>
  `(${bootTheme.toString()})(${JSON.stringify(options)});\n`;
