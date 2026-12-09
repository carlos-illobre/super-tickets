// Terminar la revisión (03 · R4.4–R4.7): «Guardar» guarda aunque no cierre y vuelve a donde estaba
// con el aviso de guardado; sin fecha no se guarda y se dice qué falta; «Descartar» pide confirmación;
// sin conexión no se hace nada de eso.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { homeWith, reviewTicket, savedNotice } from '../../testing/receipts.ts';
import { lastDraft, openReview, reviewPath as path, ready } from '../../testing/review.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { duplicateKit } from '../../views/standard/receipt-upload/duplicate-kit.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

const saveRoute = `POST ${path}/save`;
const diarco = {
  store: 'Diarco Barrio',
  date: '2026-12-06',
  receiptNumber: '02809-00202637',
  totalCents: 7_708_215,
};
const notice = savedNotice({ summary: { ...savedNotice().summary, notBalancedByCents: 125_000 } });
const saved = [200, { purchaseId: 'p1', notice }] as const;

describe('guardar desde la revisión', () => {
  it('receipt-upload-E18: uno que no cierra se guarda, vuelve a Inicio y avisa «No cierra por $ 1.250,00»', async () => {
    const server = await openReview([200, reviewTicket()], {
      [saveRoute]: [...saved],
      'POST /api/receipt-upload/notices/seen': [204, null],
    });
    await ready();
    server.set('GET /api/home', [200, homeWith([])]);
    await reviewKit.save();
    await waitFor(() => expect(location.pathname).toBe('/'));
    expect(server.calls.find((call) => call.route === saveRoute)?.body).toEqual({ version: 3 });
    expect(frameKit.notice()).toContain('No cierra por $ 1.250,00');
    expect(pendingKit.titles()).toEqual([]);
  });

  it('guarda lo último corregido: espera a que llegue y usa su versión', async () => {
    const server = await openReview([200, reviewTicket()], { [saveRoute]: [...saved] });
    await ready();
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '1');
    await reviewKit.sheetPress('Listo');
    await reviewKit.save();
    await waitFor(() =>
      expect(server.calls.find((call) => call.route === saveRoute)?.body).toEqual({ version: 4 }),
    );
    expect(lastDraft(server)?.draft.receiptNumber).toBe('1');
  });

  it('receipt-upload-E19: sin fecha no se guarda y dice «Falta la fecha», hasta que se completa', async () => {
    const server = await openReview([200, reviewTicket({ date: null })]);
    await ready();
    expect(reviewKit.missing()).toBeNull();
    await reviewKit.save();
    expect(reviewKit.missing()).toBe('Falta la fecha');
    expect(server.calls.some((call) => call.route === saveRoute)).toBe(false);
    await reviewKit.editFact('Fecha');
    await reviewKit.type('Día, mes y año', '06/12/2026');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.missing()).toBeNull();
  });

  it('dice todo lo que falta: el comercio, el total y los importes', async () => {
    const lines = reviewTicket().draft.lines.map((line, at) =>
      at === 0 ? { ...line, amountCents: null } : line,
    );
    await openReview([
      200,
      reviewTicket({ store: { tradeName: null, taxId: null }, totalCents: null, lines }),
    ]);
    await ready();
    await reviewKit.save();
    expect(reviewKit.missing()).toBe('Falta el comercio · Falta el total · Faltan importes');
  });

  it('si otro celular lo cambió, no se guarda: se trae como quedó', async () => {
    const server = await openReview([200, reviewTicket()], {
      [saveRoute]: [409, { error: 'stale' }],
    });
    await ready();
    server.set(`GET ${path}`, [200, reviewTicket({ receiptNumber: '9999' }, { version: 7 })]);
    await reviewKit.save();
    await waitFor(() => expect(reviewKit.facts()[4]?.[1]).toBe('9999'));
    expect(frameKit.notice()).toBe('El ticket cambió en otro celular: se ve como quedó.');
    expect(location.pathname).toBe('/review/r1');
  });

  it('receipt-upload-E33: si con lo corregido es repetido, no se guarda y aparece «Ya cargaste este ticket»', async () => {
    const next = { ...diarco, branch: null, time: null };
    await openReview([200, reviewTicket()], {
      [saveRoute]: [409, { error: 'duplicate', duplicateOf: 'p1' }],
      [`GET ${path}/duplicate`]: [200, { id: 'r1', read: true, previous: null, next }],
    });
    await ready();
    await reviewKit.save();
    await waitFor(() => expect(location.pathname).toBe('/duplicate/r1'));
    await waitFor(() => expect(duplicateKit.status()).toContain('Ya cargaste este ticket'));
  });

  it('si no se pudo guardar, lo dice y queda en la revisión', async () => {
    await openReview([200, reviewTicket()], { [saveRoute]: [500, { error: 'unexpected' }] });
    await ready();
    await reviewKit.save();
    await waitFor(() => expect(frameKit.notice()).toBe('No se pudo guardar. Revisá la conexión.'));
    expect(location.pathname).toBe('/review/r1');
  });
});

describe('descartar o dejar para después', () => {
  it('receipt-upload-E21: «Descartar» pide confirmación y, al confirmar, sale de los tickets en curso', async () => {
    const server = await openReview([200, reviewTicket()], {
      [`DELETE ${path}`]: [204, null],
    });
    await ready();
    await reviewKit.discard();
    expect(reviewKit.sheetTitle()).toBe('¿Descartar este ticket?');
    server.set('GET /api/receipt-upload/pending', [200, { receipts: [], notices: [] }]);
    server.set('GET /api/home', [200, homeWith([])]);
    await reviewKit.confirmDiscard();
    await waitFor(() => expect(location.pathname).toBe('/'));
    expect(server.calls.some((call) => call.route === `DELETE ${path}`)).toBe(true);
    await waitFor(() => expect(pendingKit.titles()).toEqual([]));
  });

  it('«Cancelar» no descarta nada', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.discard();
    await reviewKit.cancelDiscard();
    expect(reviewKit.sheetTitle()).toBeNull();
    expect(server.calls.some((call) => call.route === `DELETE ${path}`)).toBe(false);
  });

  it('si no se pudo descartar, lo dice y queda en la revisión', async () => {
    await openReview([200, reviewTicket()], { [`DELETE ${path}`]: [500, { error: 'unexpected' }] });
    await ready();
    await reviewKit.discard();
    await reviewKit.confirmDiscard();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo descartar. Revisá la conexión.'),
    );
    expect(location.pathname).toBe('/review/r1');
  });

  it('receipt-upload-E20: al salir sin guardar sigue para revisar en Inicio', async () => {
    const server = await openReview();
    await ready();
    history.back();
    await waitFor(() => expect(location.pathname).toBe('/'));
    await waitFor(() => expect(pendingKit.titles()).toHaveLength(1));
    expect(server.calls.some((call) => call.route === `DELETE ${path}`)).toBe(false);
  });

  it('R4.7: sin conexión no se guarda ni se descarta, y lo dice', async () => {
    const server = await openReview();
    await ready();
    expect(reviewKit.offlineHint()).toBeNull();
    server.goOffline();
    await waitFor(() => expect(reviewKit.canFinish()).toBe(false));
    expect(reviewKit.offlineHint()).toBe('Sin conexión se puede mirar, pero no guardar.');
  });
});
