// El conductor de la revisión de un ticket para las pruebas (ADR-005): lo que se ve y se toca, como
// lo ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { itemsIn } from '../purchases/purchase-kit.ts';

const main = () => screen.getByRole('main', { name: 'Revisar ticket' });
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => String(element.textContent));
const sheet = () => screen.getByRole('dialog');
const viewer = () => screen.queryByRole('dialog', { name: 'Foto del ticket' });
const click = (element: Element) => userEvent.click(element);

export const reviewKit = {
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
  // Cada dato: el rótulo, lo que dice y su etiqueta, y si está marcado.
  facts: () =>
    [...main().querySelectorAll('.facts .kv')].map((row) => [
      String(row.querySelector('.k')?.textContent),
      String(row.querySelector('.v')?.firstChild?.textContent),
      row.querySelector('.tag')?.textContent ?? null,
      row.classList.contains('flag') ? 'marcado' : null,
    ]),
  lines: () => itemsIn(main()),
  flaggedLines: () => texts(main(), '.item.flag .nm'),
  noLines: () => main().querySelector('.none')?.textContent,
  purchaseDiscounts: () => texts(main(), '.purchase-discounts .kv').map((text) => text.trim()),
  totals: () => texts(main(), '.totals .ln').map((text) => text.trim()),
  totalTag: () => main().querySelector('.totals .tag')?.textContent ?? null,
  message: () => (main().querySelector('.purchase-empty p') as HTMLElement).textContent,
  canEdit: () =>
    [...main().querySelectorAll('.facts button, .item .body, .link-btn')].every(
      (button) => !button.hasAttribute('disabled'),
    ),
  // Tocar un dato por su rótulo, un renglón por su orden o el total.
  editFact: (label: string) =>
    click(
      [...main().querySelectorAll('.facts button.kv')].find(
        (row) => row.querySelector('.k')?.textContent === label,
      ) as Element,
    ),
  editLine: (index: number) => click(main().querySelectorAll('.item .body')[index] as Element),
  editTotal: () => click(main().querySelector('.totals .ln.total') as Element),
  editDiscount: (index: number) =>
    click(main().querySelectorAll('.purchase-discounts .kv')[index] as Element),
  press: (name: string) => click(within(main()).getByRole('button', { name })),
  // La hoja abierta.
  sheetTitle: () => screen.queryByRole('dialog')?.getAttribute('aria-label') ?? null,
  sheetNote: () => sheet().querySelector('.q')?.textContent ?? null,
  value: (label: string) => (within(sheet()).getByLabelText(label) as HTMLInputElement).value,
  async type(label: string, text: string) {
    const input = within(sheet()).getByLabelText(label);
    await userEvent.clear(input);
    if (text !== '') await userEvent.type(input, text);
  },
  async typeDiscount(index: number, name: string, amount: string) {
    const names = within(sheet()).getAllByLabelText('Nombre del descuento');
    const amounts = within(sheet()).getAllByLabelText('Importe del descuento');
    await userEvent.clear(names[index] as HTMLElement);
    if (name !== '') await userEvent.type(names[index] as HTMLElement, name);
    await userEvent.clear(amounts[index] as HTMLElement);
    if (amount !== '') await userEvent.type(amounts[index] as HTMLElement, amount);
  },
  removeDiscountInSheet: (index: number) =>
    click(within(sheet()).getAllByRole('button', { name: 'Quitar descuento' })[index] as Element),
  discountsInSheet: () => within(sheet()).queryAllByLabelText('Nombre del descuento').length,
  sheetPress: (name: string) => click(within(sheet()).getByRole('button', { name })),
  sheetError: () => screen.getByRole('alert').textContent,
  closeSheet: () => click(screen.getByRole('button', { name: 'Cerrar' })),
  // La lista de comercios: cada uno con su CUIT y si es el elegido.
  storeRows: () =>
    [...sheet().querySelectorAll('.row')].map((row) => [
      String(row.querySelector('b')?.textContent),
      String(row.querySelector('small')?.textContent),
      row.getAttribute('aria-current') === 'true' ? 'elegido' : null,
    ]),
  sheetHas: (name: string) => within(sheet()).queryByRole('button', { name }) !== null,
  chooseStore: (name: string) =>
    click(within(sheet()).getByRole('button', { name: new RegExp(`^${name}`) })),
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
