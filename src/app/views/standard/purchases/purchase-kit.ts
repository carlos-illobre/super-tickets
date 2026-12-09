// El conductor del detalle de una compra para las pruebas (ADR-005): lo que se ve y se toca, como lo
// ve la persona.
import { screen } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main', { name: 'Compra' });
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => String(element.textContent));
const viewer = () => screen.queryByRole('dialog', { name: 'Ticket' });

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

export const purchaseKit = {
  title: () => main().querySelector('h1')?.textContent,
  facts: () =>
    [...main().querySelectorAll('.facts .kv')].map((row) => [
      row.querySelector('dt')?.textContent,
      row.querySelector('dd')?.textContent,
    ]),
  // Sin lápices ni «Borrar compra»: todavía no se corrige.
  canEdit: () => screen.queryByRole('button', { name: /Borrar compra|Corregir/ }) !== null,
  itemsTitle: () => main().querySelector('.items')?.getAttribute('aria-label'),
  items: () => itemsIn(main()),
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
      line.querySelector('dt')?.textContent,
      line.querySelector('dd')?.textContent,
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
