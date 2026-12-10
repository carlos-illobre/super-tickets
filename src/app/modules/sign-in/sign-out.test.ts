// «Salir» (01 · R3.4, E12): cierra la sesión, queda la pantalla para entrar, «atrás» no muestra nada
// de adentro y Google vuelve a pedir la cuenta.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { signInKit } from '../../views/standard/sign-in/sign-in-kit.ts';

describe('salir', () => {
  it('sign-in-E12: queda la pantalla para entrar y «atrás» no muestra nada de adentro', async () => {
    const server = fakeServer();
    await openSignedIn();
    await frameKit.go('Más');
    await frameKit.signOut();
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
    expect(server.asked()).toContain('POST /api/sign-in/sign-out');
    expect(location.pathname).toBe('/');
    act(() => {
      history.back();
    });
    expect(signInKit.isShown()).toBe(true);
  });

  it('al volver a entrar, Google pide elegir la cuenta otra vez', async () => {
    await openSignedIn();
    await frameKit.go('Más');
    await frameKit.signOut();
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
    expect(localStorage.getItem('super-tickets.google-forget')).toBe('yes');
  });
});
