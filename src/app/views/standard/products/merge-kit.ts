// El conductor de «Unir con otro» para las pruebas (ADR-005): qué elegir, la caja para buscar, los
// productos y la confirmación, como los ve y los toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main', { name: 'Unir con otro' });
const rows = () => [...main().querySelectorAll('.list .row')];
const confirm = () => screen.queryByRole('dialog', { name: '¿Unir los dos productos?' });

export const mergeKit = {
  intro: () => main().querySelector('.intro')?.textContent,
  placeholder: () => within(main()).getByRole('searchbox').getAttribute('placeholder'),
  rows: () => rows().map((row) => row.querySelector('.main b')?.textContent),
  canChoose: () => rows().every((row) => !(row as HTMLButtonElement).disabled),
  message: () => main().querySelector('.empty p, .purchase-empty p')?.textContent ?? null,
  type: (text: string) => userEvent.type(within(main()).getByRole('searchbox'), text),
  clear: () => userEvent.click(within(main()).getByRole('button', { name: 'Borrar' })),
  choose: (name: string) =>
    userEvent.click(
      rows().find((row) => row.querySelector('.main b')?.textContent === name) as Element,
    ),
  question: () => confirm()?.querySelector('.q')?.textContent ?? null,
  confirm: () =>
    userEvent.click(within(confirm() as HTMLElement).getByRole('button', { name: 'Unir' })),
  cancel: () =>
    userEvent.click(within(confirm() as HTMLElement).getByRole('button', { name: 'Cancelar' })),
  retry: () => userEvent.click(within(main()).getByRole('button', { name: 'Reintentar' })),
};
