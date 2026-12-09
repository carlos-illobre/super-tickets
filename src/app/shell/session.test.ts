// La sesión del marco (01 · R3): si el servidor dice que se cerró, se vuelve a pedir entrar; el aviso
// del pie con su botón.
import { screen, waitFor } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { openApp } from '../testing/open.ts';
import { signInKit } from '../views/standard/sign-in/sign-in-kit.ts';

describe('la sesión', () => {
  it('cuando el servidor dice que se cerró, aparece la pantalla para entrar', async () => {
    await openApp();
    await signInKit.googleSignsIn();
    await screen.findByRole('main', { name: 'Inicio' });
    const { api } = await import('../platform/api.ts');
    api.sessionClosed.set(true);
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
    await signInKit.googleSignsIn();
    expect(await screen.findByRole('main', { name: 'Inicio' })).toBeTruthy();
  });

  it('el aviso con «Deshacer»: tocarlo lo cierra y hace lo suyo', async () => {
    await openApp();
    await signInKit.googleSignsIn();
    await screen.findByRole('main', { name: 'Inicio' });
    const { notices } = await import('../platform/notices.ts');
    const undo = vi.fn();
    notices.notify('Se quitó la huella', { label: 'Deshacer', run: undo });
    await userEvent.click(await screen.findByRole('button', { name: 'Deshacer' }));
    expect(undo).toHaveBeenCalledOnce();
    expect(screen.queryByText('Se quitó la huella')).toBeNull();
  });
});
