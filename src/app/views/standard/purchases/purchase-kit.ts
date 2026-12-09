// El conductor del detalle de una compra para las pruebas (ADR-005): lo que se ve y se toca, como lo
// ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { editingKit } from '../receipt-upload/editing-kit.ts';
import { markOf } from '../stores/mark-kit.ts';

const main = () => screen.getByRole('main', { name: 'Compra' });
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => String(element.textContent));
const viewer = () => screen.queryByRole('dialog', { name: 'Ticket' });

const editing = editingKit(main);

export const purchaseKit = {
  ...editing,
  title: () => main().querySelector('h1')?.textContent,
  // Cada dato con lo que dice.
  facts: () => editing.facts().map(([label, value]) => [label, value]),
  // La marca chica al lado del comercio.
  storeMark: () => markOf(main().querySelector('.facts .kv') as Element),
  hint: () => String(main().querySelector('.edit-hint')?.textContent),
  itemsTitle: () => main().querySelector('.items')?.getAttribute('aria-label'),
  items: () => editing.lines(),
  flaggedItems: () => texts(main(), '.item.flag .nm'),
  purchaseDiscounts: () => {
    const none = main().querySelector('.none');
    if (none) return [String(none.textContent)];
    return [...main().querySelectorAll('.purchase-discounts .kv')].map((row) =>
      texts(row, 'span').join(' '),
    );
  },
  totals: () =>
    [...main().querySelectorAll('.totals .ln')].map((line) => [
      line.querySelector('.l')?.textContent?.trim(),
      line.querySelector('.num')?.textContent,
    ]),
  notBalanced: () => main().querySelector('.totals .tag')?.textContent ?? null,
  message: () => main().querySelector('.purchase-empty p')?.textContent ?? null,
  retry: () => userEvent.click(screen.getByRole('button', { name: 'Reintentar' })),
  // Toca el nombre del producto de un ítem, que lleva a su producto.
  openProduct: (name: string) => userEvent.click(within(main()).getByRole('button', { name })),
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
  canSeeReceipt: () => screen.queryByRole('button', { name: 'Ver ticket' }) !== null,
  seeReceipt: () => userEvent.click(screen.getByRole('button', { name: 'Ver ticket' })),
  // «Ver ticket»: cuántas copias se ven, sus rótulos, el zoom y sus botones.
  copies: () => viewer()?.querySelectorAll('img').length ?? 0,
  captions: () => texts(viewer() as HTMLElement, '.cap'),
  // La copia en texto de un ticket que vino en el texto de un mail.
  textCopies: () => texts(viewer() as HTMLElement, '.text-copy'),
  zoom: () => ((viewer() as HTMLElement).querySelector('.in') as HTMLElement).style.width,
  receiptFailed: () => viewer()?.querySelector('.viewer-failed') !== null && viewer() !== null,
  // «Borrar compra» y su confirmación (R5.1).
  remove: () =>
    userEvent.click(
      within(main()).getAllByRole('button', { name: 'Borrar compra' })[0] as HTMLElement,
    ),
  confirmation: () => {
    const dialog = screen.queryByRole('dialog', { name: /^¿Borrar/ });
    return (
      dialog && [dialog.querySelector('h3')?.textContent, dialog.querySelector('.q')?.textContent]
    );
  },
  confirmRemove: () =>
    userEvent.click(
      within(screen.getByRole('dialog', { name: /^¿Borrar/ })).getByRole('button', {
        name: 'Borrar compra',
      }),
    ),
  cancelRemove: () =>
    userEvent.click(
      within(screen.getByRole('dialog', { name: /^¿Borrar/ })).getByRole('button', {
        name: 'Cancelar',
      }),
    ),
  can: (name: string) => !screen.getByRole('button', { name }).hasAttribute('disabled'),
  press: (name: string) => userEvent.click(screen.getByRole('button', { name })),
};
