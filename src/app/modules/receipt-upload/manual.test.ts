// «Completar a mano» (02 · R5.1; 03 · E23): en uno que no se pudo leer del que se leyó algo, abre la
// revisión con lo leído; la tarjeta de revisión dice que se completa a mano.
import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt, reviewTicket } from '../../testing/receipts.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const base = '/api/receipt-upload/receipts/r1';
const blurry = (change = {}) =>
  receipt({ id: 'r1', state: 'failed', failure: 'blurry', canComplete: true, ...change });

async function openWith(receipts: Parameters<typeof homeWith>[0], routes: Routes = {}) {
  const server = fakeServer({ 'GET /api/home': [200, homeWith(receipts)], ...routes });
  await openSignedIn();
  await waitFor(() => expect(pendingKit.titles().length).toBe(receipts.length));
  return server;
}

describe('completar a mano', () => {
  it('receipt-reader-E23: una foto borrosa de la que se leyó algo ofrece «Sacar otra», «Completar a mano» y «Descartar»', async () => {
    await openWith([blurry()]);
    expect(pendingKit.cards()[0]?.buttons).toEqual(['Sacar otra', 'Completar a mano', 'Descartar']);
  });

  it('uno que llegó por mail no ofrece «Sacar otra»; sin nada leído, tampoco «Completar a mano»', async () => {
    await openWith([
      blurry({ source: 'mail' }),
      receipt({ id: 'r2', state: 'failed', failure: 'cut', createdAt: '2026-01-01T10:00:00Z' }),
    ]);
    expect(pendingKit.cards().map((card) => card.buttons)).toEqual([
      ['Completar a mano', 'Descartar'],
      ['Sacar otra', 'Descartar'],
    ]);
  });

  it('receipt-upload-E23: «Completar a mano» abre la revisión con lo leído', async () => {
    const server = await openWith([blurry()], {
      [`POST ${base}/manual`]: [204, null],
      [`GET ${base}`]: [200, reviewTicket({ date: null })],
    });
    await pendingKit.complete();
    await screen.findByRole('main', { name: 'Revisar ticket' });
    expect(location.pathname).toBe('/review/r1');
    expect(server.calls.some((call) => call.route === `POST ${base}/manual`)).toBe(true);
  });

  it('si no se pudo, lo dice y trae los tickets de nuevo', async () => {
    const server = await openWith([blurry()], {
      [`POST ${base}/manual`]: [409, { error: 'not-failed' }],
      'GET /api/receipt-upload/pending': [200, { receipts: [], notices: [] }],
    });
    await pendingKit.complete();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo abrir para completar. Revisá la conexión.'),
    );
    await waitFor(() => expect(pendingKit.titles()).toEqual([]));
    expect(server.calls.some((call) => call.route === 'GET /api/receipt-upload/pending')).toBe(
      true,
    );
  });

  it('la tarjeta del completado a mano dice «Para revisar: lectura incompleta: completá lo que falta»', async () => {
    await openWith([receipt({ state: 'to-review', reason: { code: 'manual', cents: null } })]);
    expect(pendingKit.titles()).toEqual([
      'Para revisar: lectura incompleta: completá lo que falta',
    ]);
  });
});
