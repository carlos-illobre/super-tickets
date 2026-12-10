// El conductor del marco para las pruebas (ADR-005): el menú, la franja de sin conexión, el aviso y
// Más, como los ve y los toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { markOf, textWithoutMark } from '../stores/mark-kit.ts';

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
  offline: () => screen.queryByText(/^Sin conexión ·/)?.textContent ?? null,
  // Una pantalla que no se pudo bajar.
  screenOffline: () => document.querySelector('main.empty p')?.textContent,
  // El texto del aviso, sin la marca del comercio (que es decorativa).
  notice: () => {
    const text = document.querySelector('.toast > span');
    return text && textWithoutMark(text);
  },
  // La marca del comercio en el aviso: el logo o la inicial.
  noticeMark: () => {
    const text = document.querySelector('.toast > span') as Element;
    return text.querySelector('.store-mark') ? markOf(text) : null;
  },
  // Cuánto dura el aviso, por la barra que se achica: 5000 u 8000.
  noticeMs: () => Number(document.querySelector('.toast-bar')?.className.match(/toast-(\d+)/)?.[1]),
  // El botón del aviso que no es «Deshacer»: «Ver».
  noticeAction: () => document.querySelector('.toast button')?.textContent ?? null,
  act: async (name: string) => userEvent.click(await screen.findByRole('button', { name })),
  undo: () => userEvent.click(screen.getByRole('button', { name: 'Deshacer' })),
  openSettings: () => userEvent.click(screen.getByRole('button', { name: /^Configuración/ })),
  openStores: () => userEvent.click(screen.getByRole('button', { name: /^Comercios/ })),
  openExport: () => userEvent.click(screen.getByRole('button', { name: /^Exportar/ })),
  signOut: () => userEvent.click(screen.getByRole('button', { name: 'Salir' })),
};
