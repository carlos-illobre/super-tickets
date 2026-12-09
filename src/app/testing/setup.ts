// Antes de cada archivo de pruebas de la aplicación: lo que le falta al navegador simulado, y que
// cada prueba arranque con la página vacía y sin tema elegido.
import { cleanup } from '@testing-library/preact';
import { afterEach, vi } from 'vitest';

// happy-dom no tiene attachInternals, que <selector-nocturno> usa solo para valer en un formulario
// (setFormValue): alcanza con uno que no hace nada.
HTMLElement.prototype.attachInternals ??= () =>
  ({ setFormValue: () => undefined }) as unknown as ElementInternals;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});
