// El conductor de la cámara para las pruebas (ADR-005): sabe cómo está armada la vista, así las
// pruebas tocan como la persona.
import { screen, waitFor, within } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';
import { expect } from 'vitest';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => userEvent.click(button(name));

export const cameraKit = {
  waitForOpen: () => screen.findByRole('main', { name: 'Cámara' }),
  // Espera el visor prendido y saca la foto.
  async shoot() {
    await waitFor(() => expect(button('Sacar la foto').hasAttribute('disabled')).toBe(false));
    await click('Sacar la foto');
  },
  // La píldora de arriba: «Parte 2».
  part: () => screen.getByText(/^Parte \d+$/, { selector: '.pill' }).textContent,
  help: () => screen.getByText(/^(Que el ticket|No se pudo sacar)/).textContent,
  // Lo que dice el botón de leer: «Leer ticket · 2 fotos».
  readLabel: () => button(/^Leer ticket/).textContent,
  read: () => click(/^Leer ticket/),
  retake: () => click('Volver a sacar'),
  addPart: () => click('Agregar otra parte'),
  canAddPart: () => !button('Agregar otra parte').hasAttribute('disabled'),
  limit: () => screen.queryByText(/^Llegaste al tope/)?.textContent ?? null,
  cancel: () => click('Cancelar'),
  back: () => click('Volver'),
  // La lista de partes: «Parte 1», «Parte 2»…, con la miniatura de cada una.
  parts: () =>
    within(screen.getByRole('list', { name: 'Partes del ticket' }))
      .getAllByRole('listitem')
      .map((item) => ({
        name: within(item).getByText(/^Parte/).textContent,
        thumbnail: item.querySelector('img')?.getAttribute('src'),
      })),
  repeat: (number: number) => click(`Repetir la parte ${number}`),
  remove: (number: number) => click(`Borrar la parte ${number}`),
  photo: () => screen.getByRole('img', { name: 'Parte 1' }).getAttribute('src'),
  denied: () => screen.queryByText('Super Tickets no tiene permiso para usar la cámara') !== null,
  deniedHelp: () => screen.getByText(/^Dáselo|^Tocá|^Dale/).textContent,
};
