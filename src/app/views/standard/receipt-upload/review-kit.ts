// El conductor de la revisión de un ticket para las pruebas (ADR-005): lo que se ve y se toca, como
// lo ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { editingKit } from './editing-kit.ts';

const main = () => screen.getByRole('main', { name: 'Revisar ticket' });
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => String(element.textContent));
const sheet = () => screen.getByRole('dialog');
const viewer = () => screen.queryByRole('dialog', { name: 'Foto del ticket' });
const click = (element: Element) => userEvent.click(element);

export const reviewKit = {
  ...editingKit(main),
  title: () => main().querySelector('.acct .t')?.textContent,
  clean: () => main().querySelector('.acct')?.classList.contains('ok'),
  account: () =>
    [...main().querySelectorAll('.acct .ln')].map((line) => [
      line.querySelector('dt')?.textContent,
      line.querySelector('dd')?.textContent,
    ]),
  why: () => texts(main(), '.acct .why'),
  chips: () => texts(main(), '.chip'),
  tapChip: (label: string) => click(within(main()).getByRole('button', { name: label })),
  highlighted: () => main().querySelector('.hl')?.id,
  message: () => (main().querySelector('.purchase-empty p') as HTMLElement).textContent,
  press: (name: string) => click(within(main()).getByRole('button', { name })),
  // El pie: «Guardar», «Descartar», lo que falta y si se puede.
  save: () => click(within(main()).getByRole('button', { name: 'Guardar' })),
  discard: () => click(within(main()).getByRole('button', { name: 'Descartar' })),
  confirmDiscard: () => click(within(sheet()).getByRole('button', { name: 'Descartar' })),
  cancelDiscard: () => click(within(sheet()).getByRole('button', { name: 'Cancelar' })),
  missing: () => main().querySelector('.foot .err')?.textContent ?? null,
  offlineHint: () => main().querySelector('.foot .hint')?.textContent ?? null,
  canFinish: () =>
    [...main().querySelectorAll('.foot .btn')].every((button) => !button.hasAttribute('disabled')),
  // «Ver foto».
  canSeePhoto: () => screen.queryByRole('button', { name: 'Ver foto' }) !== null,
  photos: () => (viewer() as HTMLElement).querySelectorAll('img').length,
  captions: () => texts(viewer() as HTMLElement, '.cap'),
  // Lo que dice la capa en lugar de las fotos, si no llegaron.
  photoText: () => ((viewer() as HTMLElement).querySelector('.sc') as HTMLElement).textContent,
  closePhoto: () => click(within(viewer() as HTMLElement).getByRole('button', { name: 'Cerrar' })),
};
