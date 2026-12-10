// El tema claro u oscuro de una aplicación web (ADR-014 de Super Tickets): aplicarlo antes de pintar
// (boot.ts), recordarlo en el dispositivo, seguir al sistema la primera vez y avisar a los selectores.
export { bootScript, bootTheme } from './boot.ts';
export type { Theme, ThemeOptions } from './options.ts';
export { createThemeStore, type ThemeStore } from './store.ts';
