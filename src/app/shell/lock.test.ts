// El candado de los 5 minutos (01 · R3.2, R3.3): oculta 3 minutos, sigue igual; más de 5, se pide
// entrar y, al entrar, se vuelve a la misma pantalla.
import { act, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openSignedIn } from '../testing/open.ts';
import { fakeServer } from '../testing/server.ts';
import { frameKit } from '../views/standard/app/frame-kit.ts';
import { signInKit } from '../views/standard/sign-in/sign-in-kit.ts';

const minute = 60_000;

// Pasa a otra aplicación, vuelve después de `ms` y la vista se entera.
function awayFor(ms: number) {
  const state = vi.spyOn(document, 'visibilityState', 'get');
  act(() => {
    state.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  vi.setSystemTime(Date.now() + ms);
  act(() => {
    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

afterEach(() => vi.useRealTimers());

describe('el candado', () => {
  it('sign-in-E08: vuelve a los 3 minutos y sigue en la misma pantalla sin que se le pida nada', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    await openSignedIn();
    await frameKit.go('Más');
    awayFor(3 * minute);
    expect(signInKit.isShown()).toBe(false);
    expect(frameKit.screen()).toBe('Más');
  });

  it('sign-in-E09: vuelve a los 6 minutos, se le pide entrar y, al entrar, sigue en la misma pantalla', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const server = fakeServer();
    await openSignedIn();
    await frameKit.go('Más');
    const before = server.asked().length;
    awayFor(6 * minute);
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
    expect(server.asked().slice(before)).not.toContain('GET /api/home');
    await signInKit.googleSignsIn();
    await waitFor(() => expect(frameKit.screen()).toBe('Más'));
  });

  it('si la vista se muestra sin haberse ocultado, no pide nada', async () => {
    await openSignedIn();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(signInKit.isShown()).toBe(false);
  });

  it('en Inicio, al volver después del candado no le pide Inicio al servidor', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const server = fakeServer();
    await openSignedIn();
    const before = server.asked().length;
    awayFor(6 * minute);
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
    expect(server.asked().slice(before)).not.toContain('GET /api/home');
  });
});
