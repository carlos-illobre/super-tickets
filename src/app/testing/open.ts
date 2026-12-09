// Abrir la aplicación en las pruebas como la abre el celular: el script de antes de pintar con el
// sistema en modo claro u oscuro, y después la vista, con sus módulos cargados de nuevo (cada vez que
// se abre, la aplicación empieza de cero; solo queda lo guardado en el dispositivo). `phone`: se toca
// con el dedo; si no, es la computadora.
import { bootTheme } from '@carlos-illobre/theme';
import { type RenderResult, render } from '@testing-library/preact';
import { h } from 'preact';
import { vi } from 'vitest';
import { themeOptions } from '../platform/theme-options.ts';

export async function openApp({ systemDark = false, phone = false } = {}): Promise<RenderResult> {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('pointer: coarse') ? phone : systemDark,
    addEventListener: () => undefined,
  }));
  vi.resetModules();
  document.head.replaceChildren(
    Object.assign(document.createElement('meta'), { name: 'theme-color', content: '' }),
  );
  bootTheme(themeOptions);
  const { StandardApp } = await import('../views/standard/index.tsx');
  return render(h(StandardApp, null));
}
