// El comercio en la revisión (03 · R4.3, E22; 05 · R1.4, E06): tocarlo abre la lista para elegirlo;
// un ticket sin CUIT también puede ir a un comercio nuevo, con el nombre que se escriba.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { reviewTicket } from '../../testing/receipts.ts';
import { lastDraft, openReview, ready } from '../../testing/review.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

const choices = 'GET /api/stores/choices';
const stores = [
  { id: 's1', name: 'Almacén Don José', taxId: null },
  { id: 's2', name: 'Diarco Barrio', taxId: '30607371799' },
];
const noTaxId = reviewTicket({
  store: { tradeName: 'ALMACEN DON JOSE', taxId: null },
  flags: [{ field: 'store', reason: 'no-tax-id' }],
});

describe('elegir el comercio', () => {
  it('receipt-upload-E22: la lista trae los comercios con su CUIT y el del ticket elegido', async () => {
    await openReview([200, reviewTicket()], { [choices]: [200, { stores }] });
    await ready();
    await reviewKit.editFact('Comercio');
    await waitFor(() =>
      expect(reviewKit.storeRows()).toEqual([
        ['Almacén Don José', 'Sin CUIT', null],
        ['Diarco Barrio', 'CUIT 30-60737179-9', 'elegido'],
      ]),
    );
    // Con CUIT no se crea uno nuevo.
    expect(reviewKit.sheetHas('Comercio nuevo, sin CUIT')).toBe(false);
  });

  it('stores-E06: un comprobante sin CUIT va a uno de la lista, y deja de estar marcado', async () => {
    const server = await openReview([200, noTaxId], { [choices]: [200, { stores }] });
    await ready();
    expect(reviewKit.facts()[0]).toEqual([
      'Comercio',
      'ALMACEN DON JOSE',
      'Sin CUIT: elegí el comercio',
      'marcado',
    ]);
    await reviewKit.editFact('Comercio');
    await waitFor(() => expect(reviewKit.storeRows()).toHaveLength(2));
    await reviewKit.chooseStore('Almacén Don José');
    expect(reviewKit.facts()[0]).toEqual(['Comercio', 'Almacén Don José', null, null]);
    await waitFor(() => expect(lastDraft(server)?.draft.storeId).toBe('s1'));
    expect(frameKit.notice()).toBe('Comercio cambiado');
  });

  it('stores-E06: o a uno nuevo, sin CUIT, con el nombre que se escriba', async () => {
    const server = await openReview([200, noTaxId], { [choices]: [200, { stores: [] }] });
    await ready();
    await reviewKit.editFact('Comercio');
    await waitFor(() => expect(reviewKit.sheetHas('Comercio nuevo, sin CUIT')).toBe(true));
    await reviewKit.sheetPress('Comercio nuevo, sin CUIT');
    expect(reviewKit.sheetTitle()).toBe('Comercio nuevo');
    expect(reviewKit.value('Nombre del comercio')).toBe('ALMACEN DON JOSE');
    await reviewKit.type('Nombre del comercio', '');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí el nombre del comercio');
    await reviewKit.type('Nombre del comercio', 'Almacén Don José');
    await reviewKit.sheetPress('Listo');
    await waitFor(() =>
      expect(lastDraft(server)?.draft).toMatchObject({
        storeId: null,
        store: { tradeName: 'Almacén Don José', taxId: null },
        flags: [],
      }),
    );
    expect(frameKit.notice()).toBe('Comercio creado');
  });

  it('sin comercio leído, el nombre del nuevo empieza vacío', async () => {
    const missing = reviewTicket({ store: { tradeName: null, taxId: null } });
    await openReview([200, missing], { [choices]: [200, { stores }] });
    await ready();
    await reviewKit.editFact('Comercio');
    await waitFor(() => expect(reviewKit.storeRows()).toHaveLength(2));
    await reviewKit.sheetPress('Comercio nuevo, sin CUIT');
    expect(reviewKit.value('Nombre del comercio')).toBe('');
  });

  it('si no llegó la lista, lo dice con «Reintentar»; tocar afuera la cierra', async () => {
    const server = await openReview([200, reviewTicket()], {
      [choices]: [500, { error: 'unexpected' }],
    });
    await ready();
    await reviewKit.editFact('Comercio');
    await waitFor(() =>
      expect(reviewKit.sheetError()).toBe('No se pudo traer la lista. Revisá la conexión.'),
    );
    server.set(choices, [200, { stores }]);
    await reviewKit.sheetPress('Reintentar');
    await waitFor(() => expect(reviewKit.storeRows()).toHaveLength(2));
    await reviewKit.closeSheet();
    expect(reviewKit.sheetTitle()).toBeNull();
  });
});
