// El conductor de Gastos para las pruebas (ADR-005): lo que se ve y se toca, como lo ve la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const main = () => screen.getByRole('main', { name: 'Gastos' });
const text = (root: Element | null | undefined, selector: string) =>
  root?.querySelector(selector)?.textContent ?? null;
const texts = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) => element.textContent);

export const spendingKit = {
  // El gasto del mes: el mes, el importe y lo del mes pasado.
  card: () => {
    const card = main().querySelector('.spend');
    return card && [text(card, '.lab'), text(card, '.amt'), text(card, 'p')];
  },
  sections: () => texts(main(), 'h2.sec'),
  // La escala y cada barra, con su nombre y si es el mes en curso o el elegido.
  grid: () => texts(main(), '.bars .g span'),
  bars: () =>
    [...main().querySelectorAll('.bars button')].map((bar) => [
      bar.getAttribute('aria-label'),
      bar.classList.contains('cur'),
      bar.getAttribute('aria-pressed') === 'true',
    ]),
  labels: () => texts(main(), '.barlab span'),
  select: (name: RegExp) =>
    userEvent.click(
      within(main().querySelector('.bars') as HTMLElement).getByRole('button', { name }),
    ),
  selected: () => {
    const row = main().querySelector('.selrow');
    return row && [...texts(row, '.ln b'), text(row, 'small')];
  },
  openSelected: () => userEvent.click(main().querySelector('.selrow') as Element),
  // Abre un mes de la lista, que se despliega primero.
  openListed: async (name: RegExp) => {
    await userEvent.click(within(main()).getByText('Ver los meses en lista'));
    const list = main().querySelector('details.tbl') as HTMLElement;
    await userEvent.click(within(list).getByRole('button', { name }));
  },
  list: () =>
    [...main().querySelectorAll('details.tbl .ln')].map((line) => [
      text(line, '.l'),
      text(line, '.num'),
    ]),
  // Cada inflación: el mes (con «en curso»), lo que dice y el número.
  inflation: () =>
    [...main().querySelectorAll('.infl')].map((row) => [
      text(row, '.main b'),
      text(row, '.main small'),
      text(row, '.v'),
    ]),
  oneMoreMonth: () => text(main(), '.card .strong'),
  message: () => text(main(), '.empty p'),
  press: (name: string | RegExp) => userEvent.click(within(main()).getByRole('button', { name })),
};
