// Los tickets en curso en Inicio (03 · pantalla 2; R2.2, R2.8, R2.9): cada estado, cuándo se cargó, y
// «Descartar» con confirmación.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { fakeServer } from '../../testing/server.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const base = '/api/receipt-upload';

async function openWith(receipts: Parameters<typeof homeWith>[0], routes = {}) {
  const server = fakeServer({ 'GET /api/home': [200, homeWith(receipts)], ...routes });
  await openSignedIn();
  await waitFor(() => expect(pendingKit.titles().length).toBe(receipts.length));
  return server;
}

describe('los tickets en curso', () => {
  it('sin tickets en curso, no se ve la lista', async () => {
    await openSignedIn();
    expect(pendingKit.cards()).toEqual([]);
  });

  it('leyendo, con los pasos que el lector ya terminó tildados (R2.9)', async () => {
    await openWith([receipt({ stepsDone: ['store-and-date'], partCount: 2 })]);
    expect(pendingKit.cards()[0]?.steps).toEqual([
      'Comercio y fecha (done)',
      'Productos y descuentos (now)',
      'Comprobar el total (next)',
    ]);
  });

  it('receipt-upload-E16: para revisar con su motivo, y con el comercio y el total si se leyeron; el más nuevo arriba', async () => {
    await openWith([
      receipt({
        id: 'a',
        state: 'to-review',
        reason: { code: 'missing-store', cents: null },
        createdAt: '2026-12-01T12:00:00Z',
      }),
      receipt({
        id: 'b',
        state: 'to-review',
        store: 'Diarco Barrio',
        totalCents: 7708215,
        reason: { code: 'not-balanced', cents: 125_000 },
        createdAt: '2026-12-02T12:00:00Z',
      }),
    ]);
    expect(pendingKit.cards().map(({ title, lines }) => [title, ...lines])).toEqual([
      [
        'Para revisar: no cierra por $ 1.250,00',
        'Diarco Barrio · $ 77.082,15',
        'Cargado 02/12 09:00 · 1 foto',
      ],
      ['Para revisar: falta el comercio', 'Sin comercio ni total', 'Cargado 01/12 09:00 · 1 foto'],
    ]);
  });

  it('uno que no se pudo leer dice por qué (02 · R5)', async () => {
    // Del mismo momento, para que el orden no dependa del reloj.
    const createdAt = new Date().toISOString();
    await openWith([
      receipt({ id: 'a', state: 'failed', failure: 'no-credit', createdAt }),
      receipt({ id: 'b', state: 'failed', failure: null, source: 'mail', createdAt }),
    ]);
    expect(pendingKit.titles()).toEqual([
      'No se pudo leer: la cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar',
      'No se pudo leer este ticket',
    ]);
    expect(pendingKit.cards()[1]?.lines).toEqual(['Cargado recién · por mail']);
  });

  it('receipt-upload-E32: «Descartar» pide confirmación y al confirmar lo borra', async () => {
    const failed = receipt({ id: 'r1', state: 'failed', failure: 'blurry' });
    const server = await openWith([failed], {
      [`DELETE ${base}/receipts/r1`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [], notices: [] }],
    });
    await pendingKit.discard();
    expect(pendingKit.confirming()).toBe(true);
    await pendingKit.cancelDiscard();
    expect(pendingKit.confirming()).toBe(false);
    expect(server.asked()).not.toContain(`DELETE ${base}/receipts/r1`);
    await pendingKit.discard();
    await pendingKit.confirmDiscard();
    await waitFor(() => expect(pendingKit.cards()).toEqual([]));
    expect(server.asked()).toContain(`DELETE ${base}/receipts/r1`);
  });

  it('sin conexión, las opciones están apagadas', async () => {
    const server = await openWith([receipt({ state: 'send-failed' })]);
    expect(pendingKit.canAct()).toBe(true);
    server.goOffline();
    await waitFor(() => expect(pendingKit.canAct()).toBe(false));
  });
});
