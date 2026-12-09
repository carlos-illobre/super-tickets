// El conductor de de dónde sale la inflación para las pruebas (ADR-005): la de un mes y la acumulada,
// lo que se ve y se toca, como lo ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main');
const text = (root: Element, selector: string) => root.querySelector(selector)?.textContent ?? null;

export const inflationKit = {
  title: () => text(main(), 'h1'),
  // El mes, contra cuál, y si se puede ir al anterior y al siguiente.
  month: () => [
    text(main(), '.monthnav .mid b'),
    text(main(), '.monthnav .mid span'),
    !screen.getByRole('button', { name: 'Mes anterior' }).hasAttribute('disabled'),
    !screen.getByRole('button', { name: 'Mes siguiente' }).hasAttribute('disabled'),
  ],
  previous: () => userEvent.click(screen.getByRole('button', { name: 'Mes anterior' })),
  next: () => userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' })),
  // La inflación en grande, lo que dice abajo y, en la acumulada, su etiqueta.
  card: () => {
    const card = main().querySelector('.spend');
    return card && [text(card, '.amt'), text(card, 'p')];
  },
  // Cada renglón: lo que dice y el número; si se abre, es un botón.
  rows: () =>
    [...main().querySelectorAll('.list .row')].map((row) => [
      text(row, '.main b'),
      text(row, '.main small'),
      text(row, '.end'),
      row.tagName === 'BUTTON',
    ]),
  open: (name: RegExp) => userEvent.click(within(main()).getByRole('button', { name })),
  message: () => text(main(), '.empty p'),
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
};
