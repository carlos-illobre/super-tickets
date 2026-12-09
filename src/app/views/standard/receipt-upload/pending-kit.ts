// El conductor de los tickets en curso para las pruebas (ADR-005): sabe cómo está armada la lista,
// así las pruebas leen y tocan como la persona.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const items = () => {
  const list = screen.queryByRole('region', { name: 'Tickets en curso' });
  return list
    ? within(list)
        .getAllByRole('listitem')
        .filter((item) => item.matches('.pt'))
    : [];
};

const card = (index: number) => items()[index] as HTMLElement;

export const pendingKit = {
  // Cada ticket: lo que dice arriba, los renglones chicos, los pasos con su estado y los botones.
  cards: () =>
    items().map((item) => ({
      title: item.getAttribute('aria-label'),
      lines: [...item.querySelectorAll('.st small')].map((line) => line.textContent),
      steps: [...item.querySelectorAll('.step')].map(
        (step) => `${step.textContent} (${step.classList[1]})`,
      ),
      buttons: within(item)
        .queryAllByRole('button')
        .map((button) => button.textContent),
    })),
  titles: () => items().map((item) => item.getAttribute('aria-label')),
  retry: (index = 0) =>
    userEvent.click(within(card(index)).getByRole('button', { name: 'Reintentar' })),
  another: (index = 0) =>
    userEvent.click(within(card(index)).getByRole('button', { name: 'Sacar otra' })),
  complete: (index = 0) =>
    userEvent.click(within(card(index)).getByRole('button', { name: 'Completar a mano' })),
  // Tocar uno para revisar.
  open: (index = 0) => userEvent.click(within(card(index)).getByRole('button')),
  discard: (index = 0) =>
    userEvent.click(within(card(index)).getByRole('button', { name: 'Descartar' })),
  canAct: (index = 0) =>
    within(card(index))
      .getAllByRole('button')
      .every((button) => !button.hasAttribute('disabled')),
  confirming: () => screen.queryByRole('dialog', { name: '¿Descartar este ticket?' }) !== null,
  confirmDiscard: () =>
    userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Descartar' })),
  cancelDiscard: () =>
    userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' })),
};
