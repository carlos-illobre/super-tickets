// El conductor del detalle de un producto para las pruebas (ADR-005): sus datos, el mes elegido del
// gráfico, el cambio, la tabla de los meses y sus compras, como los ve y los toca la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { nameSheetKit } from '../app/name-sheet-kit.ts';

const main = () => screen.getByRole('main', { name: 'Producto' });
const text = (root: Element | null | undefined, selector: string) =>
  root?.querySelector(selector)?.textContent ?? null;
const purchases = () => [...main().querySelectorAll('.list.bought .row')];

export const productKit = {
  facts: () =>
    [...main().querySelectorAll('.facts .kv')].map((row) => [text(row, '.k'), text(row, '.v')]),
  // Arriba del gráfico: el mes, su precio y cuánto cambió.
  readout: () => {
    const readout = main().querySelector('.readout');
    return [text(readout, '.small'), text(readout, 'b'), text(readout, ':scope > span')];
  },
  chosenMonth: () => text(main(), '.chart svg text.chosen'),
  hasChart: () => main().querySelector('.chart') !== null,
  delta: () => text(main(), '.delta'),
  months: () =>
    [...main().querySelectorAll('details.tbl .ln')].map((row) => String(row.textContent)),
  purchases: () =>
    purchases().map((row) =>
      [...row.querySelectorAll('b, small')].map((part) => String(part.textContent)),
    ),
  // La hoja del nombre: abrirla, escribir, «Listo», el error y tocar afuera.
  rename: () => userEvent.click(within(main()).getByRole('button', { name: /^Nombre/ })),
  canRename: () =>
    !(within(main()).getByRole('button', { name: /^Nombre/ }) as HTMLButtonElement).disabled,
  sheet: () => screen.queryByRole('dialog', { name: 'Nombre del producto' }),
  ...nameSheetKit,
  canMerge: () => within(main()).queryByRole('button', { name: 'Unir con otro' }) !== null,
  mergeHint: () => text(main(), '.merge .hint'),
  merge: () => userEvent.click(within(main()).getByRole('button', { name: 'Unir con otro' })),
  message: () => text(main(), '.purchase-empty p'),
  // Toca la franja de un mes del gráfico, por lo que dice su título: «Noviembre 2026: $ 2.400,00».
  choose: (title: string) =>
    userEvent.click(
      [...main().querySelectorAll('.chart rect')].find(
        (rect) => rect.querySelector('title')?.textContent === title,
      ) as Element,
    ),
  openPurchase: (index: number) => userEvent.click(purchases()[index] as Element),
  retry: () => userEvent.click(within(main()).getByRole('button', { name: 'Reintentar' })),
};
