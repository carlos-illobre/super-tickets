// Lo que se corrige en la revisión y en el detalle de una compra, para las pruebas (ADR-005): los
// datos, los renglones, los descuentos, el total y las hojas para corregirlos, como los ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => String(element.textContent));
const sheet = () => screen.getByRole('dialog');
const click = (element: Element) => userEvent.click(element);

// Cada ítem (o renglón, en la revisión): el producto, la descripción y el código, el renglón, el
// importe, cada descuento y lo pagado (o lo que no da).
export const itemsIn = (root: Element) =>
  [...root.querySelectorAll('.item')].map((item) => [
    String(item.querySelector('.nm')?.textContent),
    String(item.querySelector('.mono')?.textContent),
    ...texts(item, '.ln.main span'),
    ...[...item.querySelectorAll('.ln:not(.main), .err')].map((line) =>
      texts(line, 'span').join(' '),
    ),
  ]);

// La hoja abierta para corregir y la lista de los comercios.
const sheetKit = {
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
};

// Lo que dice un dato, sin la marca del comercio ni su etiqueta.
const factValue = (value: Element) =>
  [...value.childNodes].find(
    (node) => !(node instanceof Element && node.classList.contains('store-mark')),
  )?.textContent;

export const editingKit = (main: () => HTMLElement) => ({
  // Cada dato: el rótulo, lo que dice y su etiqueta, y si está marcado.
  facts: () =>
    [...main().querySelectorAll('.facts .kv')].map((row) => [
      String(row.querySelector('.k')?.textContent),
      String(factValue(row.querySelector('.v') as Element)),
      row.querySelector('.tag')?.textContent ?? null,
      row.classList.contains('flag') ? 'marcado' : null,
    ]),
  lines: () => itemsIn(main()),
  flaggedLines: () => texts(main(), '.item.flag .nm'),
  noLines: () => main().querySelector('.none')?.textContent,
  purchaseDiscounts: () => texts(main(), '.purchase-discounts .kv').map((text) => text.trim()),
  totals: () => texts(main(), '.totals .ln').map((text) => text.trim()),
  totalTag: () => main().querySelector('.totals .tag')?.textContent ?? null,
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
  ...sheetKit,
});
