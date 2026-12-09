// El conductor de Configuración para las pruebas (ADR-005): los celulares con la huella como los ve y
// los toca la persona.
import { screen, waitFor, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const list = () => screen.getByRole('list', { name: 'Celulares con la huella' });

// «Reintentar» al lado del error que dice `message`.
const retryIn = (message: RegExp) =>
  userEvent.click(
    within(screen.getByText(message).parentElement as HTMLElement).getByRole('button', {
      name: 'Reintentar',
    }),
  );

const themeSwitch = () =>
  document
    .querySelector('.theme selector-nocturno')
    ?.shadowRoot?.querySelector('button[role="switch"]') as HTMLButtonElement;

const toleranceButton = () =>
  screen.getByRole('button', { name: /^Tolerancia para que un ticket cierre/ });

export const settingsKit = {
  waitForList: () => waitFor(list),
  // Cada celular: su nombre (con «este» si es este) y sus dos líneas.
  devices: () =>
    within(list())
      .getAllByRole('listitem')
      .map((item) => String(item.textContent).replace(/Quitar$/, '')),
  remove: (name: string) => userEvent.click(screen.getByRole('button', { name: `Quitar ${name}` })),
  canRemove: (name: string) =>
    !screen.getByRole('button', { name: `Quitar ${name}` }).hasAttribute('disabled'),
  trustHere: () =>
    userEvent.click(screen.getByRole('button', { name: 'Usar la huella en este celular' })),
  canTrustHere: () => {
    const button = screen.queryByRole('button', { name: 'Usar la huella en este celular' });
    return button === null ? 'no' : button.hasAttribute('disabled') ? 'apagado' : 'sí';
  },
  failed: () => screen.queryByText(/^No se pudo traer la configuración/) !== null,
  retry: () => retryIn(/^No se pudo traer la configuración/),
  back: () => userEvent.click(screen.getByRole('button', { name: 'Volver' })),
  // La tolerancia (R2): el monto que se ve y tocarlo para cambiarlo, en la hoja del nombre.
  tolerance: () => String(toleranceButton().textContent),
  editTolerance: () => userEvent.click(toleranceButton()),
  canEditTolerance: () => !toleranceButton().hasAttribute('disabled'),
  // La dirección de los tickets por mail (R5), si está, con su línea; y «Copiar».
  mailAddress: () => document.querySelector('.mail-address p')?.textContent ?? null,
  mailHint: () => String(document.querySelector('.mail-address + .settings-hint')?.textContent),
  copyAddress: () => userEvent.click(screen.getByRole('button', { name: 'Copiar' })),
  // El tema (R6.1): el renglón y su selector de día y noche, que guarda su botón en su propia raíz.
  themeRow: () => String(document.querySelector('.theme .main')?.textContent),
  themeDark: () => themeSwitch().getAttribute('aria-checked') === 'true',
  toggleTheme: () => userEvent.click(themeSwitch()),
  toleranceNote: () => String(screen.getByRole('dialog').querySelector('.q')?.textContent),
  // Lo que cuesta leer tickets: el renglón de Configuración y su pantalla.
  waitForCosts: () =>
    waitFor(() => screen.getByRole('button', { name: /lecturas? con la IA|Todavía no se leyó/ })),
  costsSummary: () =>
    String(
      screen.getByRole('button', { name: /lecturas? con la IA|Todavía no se leyó/ }).textContent,
    ),
  openCosts: () =>
    userEvent.click(screen.getByRole('button', { name: /lecturas? con la IA|Todavía no se leyó/ })),
  // El mes que se ve, con su gasto.
  month: () => String(document.querySelector('.monthnav .mid')?.textContent),
  readings: () =>
    [...document.querySelectorAll('.reading')].map((row) => [
      row.querySelector('b')?.textContent,
      row.querySelector('small')?.textContent,
      row.querySelector(':scope > b')?.textContent,
    ]),
  // Una lectura con compra es un botón que la abre (R3.3).
  canOpenReading: (title: string) =>
    screen.queryByRole('button', { name: (name) => name.startsWith(title) }) !== null,
  openReading: (title: string) =>
    userEvent.click(screen.getByRole('button', { name: (name) => name.startsWith(title) })),
  empty: () => (document.querySelector('.costs-empty') as HTMLElement).textContent,
  previousMonth: () => userEvent.click(screen.getByRole('button', { name: 'Mes anterior' })),
  nextMonth: () => userEvent.click(screen.getByRole('button', { name: 'Mes siguiente' })),
  canGo: (name: 'Mes anterior' | 'Mes siguiente') =>
    !screen.getByRole('button', { name }).hasAttribute('disabled'),
  costsFailed: () => screen.queryByText(/^No se pudo traer lo que cuesta/) !== null,
  retryCosts: () => retryIn(/^No se pudo traer lo que cuesta/),
};
