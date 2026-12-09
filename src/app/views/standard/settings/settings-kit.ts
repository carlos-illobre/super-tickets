// El conductor de Configuración para las pruebas (ADR-005): los celulares con la huella como los ve y
// los toca la persona.
import { screen, waitFor, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const list = () => screen.getByRole('list', { name: 'Celulares con la huella' });

export const settingsKit = {
  waitForList: () => waitFor(list),
  // Cada celular: su nombre (con «este» si es este) y sus dos líneas.
  devices: () =>
    within(list())
      .getAllByRole('listitem')
      .map((item) => String(item.textContent).replace(/Quitar$/, '')),
  remove: (name: string) => userEvent.click(screen.getByRole('button', { name: `Quitar ${name}` })),
  canRemove: (name: string) =>
    !screen.getByRole('button', { name: `Quitar ${name}` }).hasAttribute('disabled'),
  trustHere: () =>
    userEvent.click(screen.getByRole('button', { name: 'Usar la huella en este celular' })),
  canTrustHere: () => {
    const button = screen.queryByRole('button', { name: 'Usar la huella en este celular' });
    return button === null ? 'no' : button.hasAttribute('disabled') ? 'apagado' : 'sí';
  },
  failed: () => screen.queryByText(/^No se pudo traer los celulares/) !== null,
  retry: () => userEvent.click(screen.getByRole('button', { name: 'Reintentar' })),
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
};
