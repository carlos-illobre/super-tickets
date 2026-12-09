import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootScript, bootTheme, createThemeStore, type ThemeOptions } from './index.ts';

const options: ThemeOptions = {
  key: 'app.theme',
  attribute: 'data-theme',
  colors: { light: '#fafaf7', dark: '#0d0d0d' },
};

// El sistema del dispositivo, en modo claro u oscuro, que la prueba puede cambiar.
function system(dark: boolean) {
  const listeners: ((event: { matches: boolean }) => void)[] = [];
  const query = {
    matches: dark,
    addEventListener: (_: string, listener: (event: { matches: boolean }) => void) =>
      listeners.push(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return (next: boolean) => {
    query.matches = next;
    for (const listener of listeners) listener({ matches: next });
  };
}

// Un navegador que no deja guardar nada (navegación privada estricta).
function withoutStorage() {
  const refuse = () => {
    throw new Error('sin almacenamiento');
  };
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse });
}

const theme = () => document.documentElement.getAttribute('data-theme');
const barColor = () =>
  document.head.querySelector('meta[name="theme-color"]')?.getAttribute('content');

beforeEach(() => {
  localStorage.clear();
  document.head.replaceChildren(
    Object.assign(document.createElement('meta'), { name: 'theme-color', content: '' }),
  );
  document.documentElement.removeAttribute('data-theme');
});
afterEach(() => vi.unstubAllGlobals());

describe('el tema antes de pintar', () => {
  it('la primera vez, el del sistema, con el color de la barra', () => {
    system(true);
    bootTheme(options);
    expect([theme(), barColor()]).toEqual(['dark', '#0d0d0d']);
    system(false);
    bootTheme(options);
    expect([theme(), barColor()]).toEqual(['light', '#fafaf7']);
  });

  it('después, el elegido en el dispositivo, aunque el sistema diga otro', () => {
    system(true);
    localStorage.setItem('app.theme', 'light');
    bootTheme(options);
    expect(theme()).toBe('light');
  });

  it('una elección rara o sin almacenamiento vale como no elegida', () => {
    system(true);
    localStorage.setItem('app.theme', 'violeta');
    bootTheme(options);
    expect(theme()).toBe('dark');
    withoutStorage();
    document.head.replaceChildren();
    bootTheme(options);
    expect(theme()).toBe('dark');
  });

  it('el script es un archivo que hace lo mismo por su cuenta', () => {
    system(true);
    const script = bootScript(options);
    expect(script).toContain('"key":"app.theme"');
    new Function(script)();
    expect(theme()).toBe('dark');
  });
});

describe('el tema con la aplicación abierta', () => {
  it('elegir lo guarda, lo aplica y avisa a todos los que lo muestran', () => {
    system(true);
    bootTheme(options);
    const store = createThemeStore(options);
    expect(store.current()).toBe('dark');
    const first = vi.fn();
    const second = vi.fn();
    store.subscribe(first);
    const stop = store.subscribe(second);
    store.choose('light');
    expect([theme(), barColor(), localStorage.getItem('app.theme')]).toEqual([
      'light',
      '#fafaf7',
      'light',
    ]);
    expect(first).toHaveBeenCalledWith('light');
    expect(second).toHaveBeenCalledWith('light');
    stop();
    store.choose('dark');
    expect(second).toHaveBeenCalledTimes(1);
    expect(store.current()).toBe('dark');
  });

  it('mientras no se eligió, sigue al sistema; después, no', () => {
    const setSystem = system(false);
    bootTheme(options);
    const store = createThemeStore(options);
    setSystem(true);
    expect(store.current()).toBe('dark');
    store.choose('light');
    setSystem(true);
    expect(theme()).toBe('light');
  });

  it('sin almacenamiento, la elección vale mientras está abierta', () => {
    const setSystem = system(false);
    const store = createThemeStore(options);
    withoutStorage();
    store.choose('dark');
    expect(theme()).toBe('dark');
    setSystem(false);
    expect(theme()).toBe('light');
  });
});
