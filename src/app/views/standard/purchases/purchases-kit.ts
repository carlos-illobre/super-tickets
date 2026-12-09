// El conductor de la lista de las compras para las pruebas (ADR-005): lo que se ve y se toca, como lo
// ve la persona.
import { screen } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { markOf } from '../stores/mark-kit.ts';

const main = () => screen.getByRole('main', { name: 'Compras' });
const text = (root: Element, selector: string) => root.querySelector(selector)?.textContent ?? null;

export const purchasesKit = {
  month: () => text(main(), '.monthnav .mid b'),
  summary: () => text(main(), '.monthnav .mid span'),
  // Cada compra: el comercio, la sucursal, la marca «no cierra», el total y cuándo.
  // La marca de cada compra: su logo o su inicial (05 · R1.6).
  marks: () => [...main().querySelectorAll('.list .row')].map(markOf),
  rows: () =>
    [...main().querySelectorAll('.list .row')].map((row) => [
      text(row, '.main b'),
      text(row, '.main small'),
      text(row, '.tag'),
      text(row, '.end b'),
      text(row, '.end small'),
    ]),
  message: () => text(main(), '.empty p'),
  can: (name: string) => !screen.getByRole('button', { name }).hasAttribute('disabled'),
  press: (name: string) => userEvent.click(screen.getByRole('button', { name })),
  open: (store: string) =>
    userEvent.click(
      [...main().querySelectorAll('.list .row')].find(
        (row) => text(row, '.main b') === store,
      ) as HTMLElement,
    ),
};
