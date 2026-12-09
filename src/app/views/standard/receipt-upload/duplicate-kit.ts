// El conductor de la pantalla Repetido para las pruebas (ADR-005): lo que se ve y se toca, como lo ve
// la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { markOf, textWithoutMark } from '../stores/mark-kit.ts';

const main = () => screen.getByRole('main', { name: 'Ticket repetido' });
const click = (name: string | RegExp) =>
  userEvent.click(within(main()).getByRole('button', { name }));

export const duplicateKit = {
  status: () => (main().querySelector('.status') as HTMLElement).textContent,
  // Cada dato: el rótulo, el de la compra guardada, el del ticket nuevo y cómo se ve.
  rows: () =>
    [...main().querySelectorAll('.vs .pair')].map((row) => {
      const [label, previous, next] = [...row.children];
      return [
        label?.textContent,
        textWithoutMark(previous as Element),
        textWithoutMark(next as Element),
        (next as Element).classList[1] ?? null,
      ];
    }),
  // La marca chica del comercio de cada lado, o nada.
  marks: () =>
    [...(main().querySelector('.vs .pair') as Element).querySelectorAll('.v')].map((side) =>
      side.querySelector('.store-mark') ? markOf(side) : null,
    ),
  hints: () => [...main().querySelectorAll('.hint')].map((hint) => hint.textContent),
  message: () => (main().querySelector('.purchase-empty p') as HTMLElement).textContent,
  canSeePrevious: () => within(main()).queryByRole('button', { name: /^Ver la anterior/ }) !== null,
  seePrevious: () => click(/^Ver la anterior/),
  replace: () => click('Reemplazar'),
  discardNew: () => click('Descartar el nuevo'),
  retry: () => click('Reintentar'),
  canAct: () =>
    [...main().querySelectorAll('.foot .btn')].every((button) => !button.hasAttribute('disabled')),
};
