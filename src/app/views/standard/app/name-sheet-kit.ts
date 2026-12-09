// La hoja del nombre en las pruebas (ADR-005), la del producto, el comercio y la sucursal: escribir,
// «Listo», el error y tocar afuera.
import { screen, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

export const nameSheetKit = {
  typeName: async (name: string) => {
    const input = within(screen.getByRole('dialog')).getByRole('textbox');
    await userEvent.clear(input);
    await userEvent.type(input, name);
  },
  done: () =>
    userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Listo' })),
  sheetError: () => screen.queryByRole('alert')?.textContent ?? null,
  closeSheet: () => userEvent.click(screen.getByRole('button', { name: 'Cerrar' })),
};
