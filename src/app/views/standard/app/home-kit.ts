// El conductor de Inicio para las pruebas (ADR-005): sabe cómo está armada la vista, así las pruebas
// tocan como la persona. El selector de día y noche guarda su botón en su propia raíz (Shadow DOM),
// donde las búsquedas por rol no llegan.
import { screen } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const switchButton = () => {
  const selector = document.querySelector('selector-nocturno');
  const button = selector?.shadowRoot?.querySelector<HTMLButtonElement>('button[role="switch"]');
  if (!button) throw new Error('No está el selector de día y noche');
  return button;
};

export const homeKit = {
  // Si el selector se ve de noche, y su nombre para los lectores de pantalla.
  themeSwitch: () => ({
    dark: switchButton().getAttribute('aria-checked') === 'true',
    label: switchButton().getAttribute('aria-label'),
  }),
  toggleTheme: () => userEvent.click(switchButton()),
  firstTime: () => screen.queryByText('Sacale una foto a tu primer ticket') !== null,
  byMail: () => screen.queryByText('También podés reenviar un ticket por mail.') !== null,
  seeMail: () => userEvent.click(screen.getByRole('button', { name: 'Ver cómo' })),
  loading: () => screen.queryByLabelText('Cargando Inicio') !== null,
  failed: () => screen.queryByText(/^No se pudo traer Inicio/) !== null,
  retry: () => userEvent.click(screen.getByRole('button', { name: 'Reintentar' })),
  upload: () => userEvent.click(screen.getByRole('button', { name: 'Cargar ticket' })),
  canUpload: () => !screen.getByRole('button', { name: 'Cargar ticket' }).hasAttribute('disabled'),
  uploadHint: () => screen.queryByText(/^Hace falta conexión/)?.textContent ?? null,
  // El gasto del mes: el mes, el importe y lo del mes pasado, como se leen.
  spending: () => {
    const card = document.querySelector('main .spend');
    return (
      card && [
        card.querySelector('.lab')?.textContent,
        card.querySelector('.amt')?.textContent,
        card.querySelector('p')?.textContent,
      ]
    );
  },
  openSpending: () => userEvent.click(document.querySelector('main .spend') as Element),
  isOpen: () => screen.queryByRole('main', { name: 'Inicio' }) !== null,
};
