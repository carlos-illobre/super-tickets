// El conductor del marco para las pruebas (ADR-005): el menú, la franja de sin conexión, el aviso y
// Más, como los ve y los toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const menu = () => screen.getByRole('navigation', { name: 'Menú' });

export const frameKit = {
  // Los destinos del menú y cuál está marcado.
  tabs: () =>
    within(menu())
      .getAllByRole('button')
      .map((button) => ({
        name: button.textContent,
        current: button.getAttribute('aria-current') === 'page',
      })),
  go: (name: string) => userEvent.click(within(menu()).getByRole('button', { name })),
  // La pantalla que se ve, por su nombre.
  screen: () => screen.getByRole('main').getAttribute('aria-label'),
  offline: () => screen.queryByText(/^Sin conexión/)?.textContent ?? null,
  notice: () => document.querySelector('.toast span')?.textContent ?? null,
  undo: () => userEvent.click(screen.getByRole('button', { name: 'Deshacer' })),
  openSettings: () => userEvent.click(screen.getByRole('button', { name: /^Configuración/ })),
  signOut: () => userEvent.click(screen.getByRole('button', { name: 'Salir' })),
};
