// Lo corregido en la revisión queda en el servidor (R4.5, R4.7) y «Ver foto» trae las fotos recién
// entonces (R4.2).

import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { reviewTicket } from '../../testing/receipts.ts';
import { lastDraft, openReview, reviewPath as path, ready } from '../../testing/review.ts';
import type { Route } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

describe('guardar lo corregido', () => {
  it('receipt-upload-E35: lo corregido se manda con la versión, que sigue sumando', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '0001-1');
    await reviewKit.sheetPress('Listo');
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '0001-2');
    await reviewKit.sheetPress('Listo');
    await waitFor(() => expect(lastDraft(server)?.version).toBe(4));
    expect(lastDraft(server)?.draft.receiptNumber).toBe('0001-2');
  });

  it('si otro celular lo cambió, se trae como quedó', async () => {
    const server = await openReview([200, reviewTicket()], {
      [`PUT ${path}/draft`]: [409, { error: 'stale' }],
    });
    await ready();
    server.set(`GET ${path}`, [200, reviewTicket({ receiptNumber: '9999' }, { version: 7 })]);
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '1');
    await reviewKit.sheetPress('Listo');
    await waitFor(() => expect(reviewKit.facts()[4]?.[1]).toBe('9999'));
    expect(frameKit.notice()).toBe('El ticket cambió en otro celular: se ve como quedó.');
  });

  it('si no se pudo guardar, vuelve a como estaba y lo dice', async () => {
    await openReview([200, reviewTicket()], {
      [`PUT ${path}/draft`]: [500, { error: 'unexpected' }],
    });
    await ready();
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '1');
    await reviewKit.sheetPress('Listo');
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo guardar el cambio. Revisá la conexión.'),
    );
    expect(reviewKit.facts()[4]?.[1]).toBe('02809-00202637');
  });

  it('sin conexión se mira pero no se corrige (R4.7)', async () => {
    const server = await openReview();
    await ready();
    expect(reviewKit.canEdit()).toBe(true);
    server.goOffline();
    await waitFor(() => expect(reviewKit.canEdit()).toBe(false));
    expect(reviewKit.title()).toBe('No cierra por $ 1.250,00');
    server.goOnline();
    await waitFor(() => expect(reviewKit.canEdit()).toBe(true));
  });
});

describe('«Ver foto»', () => {
  it('trae las fotos recién al tocarlo, con su número y zoom', async () => {
    const photo: Route = () => new Response(new Blob(['jpeg']), { status: 200 });
    const server = await openReview([200, reviewTicket({}, { partCount: 2 })], {
      [`GET ${path}/parts/1`]: photo,
      [`GET ${path}/parts/2`]: photo,
    });
    await ready();
    expect(server.asked()).not.toContain(`GET ${path}/parts/1`);
    await reviewKit.press('Ver foto');
    await waitFor(() => expect(reviewKit.photos()).toBe(2));
    expect(reviewKit.captions()).toEqual([
      'Foto 1 de 2',
      'Foto 2 de 2',
      'La foto original se borra cuando el ticket se guarda o se descarta.',
    ]);
  });

  it('si no llega, lo dice; una foto sola va sin número', async () => {
    const server = await openReview([200, reviewTicket()], {
      [`GET ${path}/parts/1`]: [404, { error: 'not-found' }],
    });
    await ready();
    await reviewKit.press('Ver foto');
    await waitFor(() =>
      expect(reviewKit.photoText()).toBe('No se pudo traer la foto. Revisá la conexión.'),
    );
    await reviewKit.closePhoto();
    server.set(`GET ${path}/parts/1`, () => new Response(new Blob(['jpeg']), { status: 200 }));
    await reviewKit.press('Ver foto');
    await waitFor(() => expect(reviewKit.photos()).toBe(1));
    expect(reviewKit.captions()).toEqual([
      'La foto original se borra cuando el ticket se guarda o se descarta.',
    ]);
  });

  it('uno que llegó por mail no tiene foto para ver', async () => {
    await openReview([200, reviewTicket({}, { source: 'mail' })]);
    await ready();
    expect(reviewKit.canSeePhoto()).toBe(false);
  });
});
