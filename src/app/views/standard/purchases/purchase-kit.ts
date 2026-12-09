// El conductor del detalle de una compra para las pruebas (ADR-005): lo que se ve y se toca, como lo
// ve la persona.
import { screen } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { editingKit } from '../receipt-upload/editing-kit.ts';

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
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
  canSeeReceipt: () => screen.queryByRole('button', { name: 'Ver ticket' }) !== null,
  seeReceipt: () => userEvent.click(screen.getByRole('button', { name: 'Ver ticket' })),
  // «Ver ticket»: cuántas copias se ven, sus rótulos, el zoom y sus botones.
  copies: () => viewer()?.querySelectorAll('img').length ?? 0,
  captions: () => texts(viewer() as HTMLElement, '.cap'),
  zoom: () => ((viewer() as HTMLElement).querySelector('.in') as HTMLElement).style.width,
  receiptFailed: () => viewer()?.querySelector('.viewer-failed') !== null && viewer() !== null,
  can: (name: string) => !screen.getByRole('button', { name }).hasAttribute('disabled'),
  press: (name: string) => userEvent.click(screen.getByRole('button', { name })),
};
