// El conductor de Comercios y de un comercio para las pruebas (ADR-005): lo que se ve y se toca, como
// lo ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { nameSheetKit } from '../app/name-sheet-kit.ts';
import { markOf } from './mark-kit.ts';

const text = (root: Element | null | undefined, selector: string) =>
  root?.querySelector(selector)?.textContent ?? null;
const storesMain = () => screen.getByRole('main', { name: 'Comercios' });
const storeMain = () => screen.getAllByRole('main')[0] as HTMLElement;

export const storesKit = {
  // Cada comercio: su marca, su nombre y cuántas compras y la última.
  rows: () =>
    [...storesMain().querySelectorAll('.list .row')].map((row) => [
      markOf(row),
      text(row, '.main b'),
      text(row, '.main small'),
    ]),
  message: () => text(storesMain(), '.empty p, .purchase-empty p'),
  open: (name: string) =>
    userEvent.click(within(storesMain()).getByRole('button', { name: new RegExp(name) })),
  retry: () => userEvent.click(within(storesMain()).getByRole('button', { name: 'Reintentar' })),
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
};

export const storeKit = {
  title: () => text(storeMain(), 'h1'),
  // La marca, el nombre y el CUIT.
  mark: () => markOf(storeMain().querySelector('.named') as Element),
  name: () => text(storeMain(), '.named .name > span'),
  taxId: () => text(storeMain(), '.facts .v.num'),
  chains: () => text(storeMain(), '.chains'),
  branches: () =>
    [...storeMain().querySelectorAll('.branches .row')].map((row) => [
      text(row, '.main b'),
      text(row, '.main small'),
    ]),
  notes: () => [...storeMain().querySelectorAll('.note')].map((note) => note.textContent),
  message: () => text(storeMain(), '.purchase-empty p'),
  retry: () => userEvent.click(within(storeMain()).getByRole('button', { name: 'Reintentar' })),
  // El nombre del comercio y la hoja de una sucursal, con la hoja del nombre.
  rename: () => userEvent.click(within(storeMain()).getByRole('button', { name: /^Nombre/ })),
  canRename: () =>
    !(within(storeMain()).getByRole('button', { name: /^Nombre/ }) as HTMLButtonElement).disabled,
  openBranch: (name: string) =>
    userEvent.click(within(storeMain()).getByRole('button', { name: new RegExp(`^${name}`) })),
  canOpenBranch: (name: string) =>
    !(
      within(storeMain()).getByRole('button', {
        name: new RegExp(`^${name}`),
      }) as HTMLButtonElement
    ).disabled,
  sheet: () => screen.queryByRole('dialog')?.getAttribute('aria-label') ?? null,
  // Lo que ofrece la hoja de una sucursal.
  actions: () =>
    [...screen.getByRole('dialog').querySelectorAll('.stack .btn')].map(
      (button) => button.textContent,
    ),
  act: (name: string) =>
    userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name })),
  // Unir: la otra sucursal, el nombre que queda y la consecuencia.
  question: () => text(screen.getByRole('dialog'), '.q'),
  others: () =>
    [...screen.getByRole('dialog').querySelectorAll('.list .row b')].map(
      (name) => name.textContent,
    ),
  names: () =>
    screen
      .getAllByRole('radio')
      .map((radio) => [radio.closest('label')?.textContent, (radio as HTMLInputElement).checked]),
  keep: (name: string) => userEvent.click(screen.getByRole('radio', { name })),
  consequence: () => text(screen.getByRole('dialog'), '.consequence'),
  ...nameSheetKit,
};
