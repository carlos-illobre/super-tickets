// El conductor de los servicios en Configuración para las pruebas (ADR-005): los renglones, la hoja
// de cada servicio y la confirmación con Google, como los ve y los toca la persona.
import { screen, waitFor, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { expect } from 'vitest';

const services = () => document.querySelector('.services') as HTMLElement;
const sheet = () => screen.getByRole('dialog', { name: /^(La IA|Los tickets por mail)/ });
const googleFrame = () =>
  document.querySelector<HTMLIFrameElement>('iframe[title="Continuar con Google"]');

export const servicesKit = {
  waitForRows: () => waitFor(() => expect(services()).not.toBeNull()),
  // Cada servicio con sus renglones, y si se puede tocar.
  rows: () =>
    [...services().querySelectorAll('.service')].map((row) =>
      [...row.querySelectorAll('b, small')].map((part) => part.textContent),
    ),
  warn: () => (services().querySelector('small.warn') as HTMLElement).textContent,
  canOpen: () => services().querySelector('button.service') !== null,
  hint: () => String((services().nextElementSibling as HTMLElement).textContent),
  open: (title: 'La IA que lee los tickets' | 'Los tickets por mail') =>
    userEvent.click(screen.getByRole('button', { name: new RegExp(`^${title}`) })),
  isOpen: () => screen.queryByRole('dialog', { name: /^(La IA|Los tickets por mail)/ }) !== null,
  // Un campo de la hoja por su etiqueta: lo que tiene, su nota y su error.
  value: (label: string) => (within(sheet()).getByLabelText(label) as HTMLInputElement).value,
  note: (label: string) =>
    String(
      (
        (
          within(sheet()).getByLabelText(label).closest('.service-field') as HTMLElement
        ).querySelector('.note') as HTMLElement
      ).textContent,
    ),
  fieldError: (label: string) =>
    (
      (
        within(sheet()).getByLabelText(label).closest('.service-field') as HTMLElement
      ).querySelector('.err') as HTMLElement
    ).textContent,
  type: async (label: string, text: string) => {
    const input = within(sheet()).getByLabelText(label);
    await userEvent.clear(input);
    if (text !== '') await userEvent.type(input, text);
  },
  models: () =>
    within(sheet())
      .getAllByRole('radio')
      .map(
        (radio) =>
          `${radio.textContent}${radio.getAttribute('aria-checked') === 'true' ? ' ✓' : ''}`,
      ),
  modelNote: () => String(sheet().querySelector('.seg + .note')?.textContent),
  chooseModel: (name: string) => userEvent.click(within(sheet()).getByRole('radio', { name })),
  test: () => userEvent.click(within(sheet()).getByRole('button', { name: /^Probar|^Probando/ })),
  canTest: () =>
    !within(sheet())
      .getByRole('button', { name: /^Probar|^Probando/ })
      .hasAttribute('disabled'),
  testStatus: () => within(sheet()).queryByRole('status')?.textContent ?? null,
  save: () => userEvent.click(within(sheet()).getByRole('button', { name: 'Guardar' })),
  canSave: () => !within(sheet()).getByRole('button', { name: 'Guardar' }).hasAttribute('disabled'),
  clear: (name: string) => userEvent.click(within(sheet()).getByRole('button', { name })),
  hasClear: (name: string) => within(sheet()).queryByRole('button', { name }) !== null,
  // El error de guardar, que va debajo de los datos.
  error: () => sheet().querySelector(':scope .service-sheet > .err')?.textContent ?? null,
  close: () =>
    userEvent.click(
      within(sheet().parentElement as HTMLElement).getByRole('button', { name: 'Cerrar' }),
    ),
  // La confirmación con Google.
  confirmShown: () => screen.queryByRole('dialog', { name: 'Confirmá que sos vos' }) !== null,
  confirmText: () =>
    String(
      screen.getByRole('dialog', { name: 'Confirmá que sos vos' }).querySelector('.q')?.textContent,
    ),
  waitForConfirm: () => waitFor(() => expect(googleFrame()).not.toBeNull()),
  googleConfirms: async (credential = 'pase-de-google') => {
    await waitFor(() => expect(googleFrame()).not.toBeNull());
    dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'credential', credential },
        origin: location.origin,
        source: googleFrame()?.contentWindow as Window | null,
      }),
    );
  },
  cancelConfirm: () =>
    userEvent.click(
      within(screen.getByRole('dialog', { name: 'Confirmá que sos vos' })).getByRole('button', {
        name: 'Cancelar',
      }),
    ),
};
