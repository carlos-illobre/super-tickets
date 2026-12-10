// El conductor de Exportar para las pruebas (ADR-005): lo que dice, qué trae cada hoja y «Bajar
// planilla», como lo ve y lo toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main', { name: 'Exportar' });
const button = () =>
  within(main()).getByRole('button', { name: /^(Bajar planilla|Armando la planilla…)$/ });

export const exportKit = {
  counts: () => main().querySelector('.counts')?.textContent ?? null,
  // Cada hoja: su título y sus columnas.
  sheets: () =>
    [...main().querySelectorAll('.list .row')].map((row) => [
      row.querySelector('b')?.textContent,
      row.querySelector('small')?.textContent,
    ]),
  button: () => button().textContent,
  canDownload: () => !button().hasAttribute('disabled'),
  download: () => userEvent.click(button()),
  downloaded: () => within(main()).queryByRole('status')?.textContent ?? null,
  failed: () => main().querySelector('.purchase-empty p')?.textContent ?? null,
  retry: () => userEvent.click(within(main()).getByRole('button', { name: 'Reintentar' })),
};
