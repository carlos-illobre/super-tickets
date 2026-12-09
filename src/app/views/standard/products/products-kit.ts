// El conductor de Productos para las pruebas (ADR-005): la caja para buscar, los productos y lo que
// dice si no hay, como lo ve y lo toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main', { name: 'Productos' });
const text = (root: Element, selector: string) => root.querySelector(selector)?.textContent ?? null;
const rowsOf = (root: Element) => [...root.querySelectorAll('.list .row')];

export const productsKit = {
  // Cada producto: el nombre, su comercio y cuántas veces, el precio y por qué.
  rows: () =>
    rowsOf(main()).map((row) => [
      text(row, '.main b'),
      text(row, '.main small'),
      text(row, '.end b'),
      text(row, '.end small'),
    ]),
  message: () => text(main(), '.empty p'),
  searchBox: () => within(main()).queryByRole('searchbox', { name: 'Buscar' }),
  type: (text: string) =>
    userEvent.type(within(main()).getByRole('searchbox', { name: 'Buscar' }), text),
  clear: () => userEvent.click(within(main()).getByRole('button', { name: 'Borrar' })),
  // Toca el producto con ese nombre, que abre su detalle.
  open: (name: string) =>
    userEvent.click(rowsOf(main()).find((row) => text(row, '.main b') === name) as Element),
  press: (name: string) => userEvent.click(within(main()).getByRole('button', { name })),
};
