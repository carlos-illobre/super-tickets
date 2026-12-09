// El aviso de lo que se guardó solo (03 · R2.3, R2.6, E07–E09, E45): aparece en cualquier pantalla,
// dura 8 segundos y «Ver» abre la compra; varios juntos se resumen en uno. Cada aviso se muestra una
// sola vez: después se le dice al servidor que ya se vio.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt, savedNotice } from '../../testing/receipts.ts';
import { fakeChannel, fakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';

const seenRoute = 'POST /api/receipt-upload/notices/seen';
const channelRoute = 'GET /api/realtime?topics=receipt-upload';
const saved = 'Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran';

describe('el aviso de lo que se guardó solo', () => {
  it('receipt-upload-E07, receipt-upload-E45: al abrir, «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran», y se avisa que se vio', async () => {
    const server = fakeServer({
      'GET /api/home': [200, homeWith([], [savedNotice()])],
      [seenRoute]: [204, null],
    });
    await openSignedIn();
    await waitFor(() => expect(frameKit.notice()).toBe(saved));
    expect(frameKit.noticeMs()).toBe(8000);
    // stores-E15: el logo chico al lado del comercio.
    await waitFor(() => expect(frameKit.noticeMark()).toBe('logo diarco'));
    await waitFor(() =>
      expect(server.calls.find((call) => call.route === seenRoute)?.body).toEqual({ ids: ['n1'] }),
    );
  });

  it('receipt-upload-E08: «Ver» abre la compra', async () => {
    fakeServer({
      'GET /api/home': [200, homeWith([], [savedNotice({ purchaseId: 'p9' })])],
      [seenRoute]: [204, null],
    });
    await openSignedIn();
    await frameKit.act('Ver');
    expect(location.pathname).toBe('/purchases/p9');
  });

  it('R2.6: varios avisos juntos se resumen en uno, sin «Ver»', async () => {
    fakeServer({
      'GET /api/home': [
        200,
        homeWith([], [savedNotice(), savedNotice({ id: 'n2', purchaseId: 'p2' })]),
      ],
      [seenRoute]: [204, null],
    });
    await openSignedIn();
    await waitFor(() => expect(frameKit.notice()).toBe('Se guardaron 2 tickets'));
    expect(frameKit.noticeAction()).toBeNull();
    expect(frameKit.noticeMark()).toBeNull();
  });

  it('una compra que no cierra lo dice en el aviso', async () => {
    const notice = savedNotice();
    fakeServer({
      'GET /api/home': [
        200,
        homeWith(
          [],
          [
            {
              ...notice,
              summary: {
                ...notice.summary,
                chain: { name: 'Coto', logo: null, initial: 'C', color: 2 },
                notBalancedByCents: 30_000,
                productCount: 1,
              },
            },
          ],
        ),
      ],
      [seenRoute]: [204, null],
    });
    await openSignedIn();
    await waitFor(() =>
      expect(frameKit.notice()).toBe(
        'Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 1 producto · No cierra por $ 300,00',
      ),
    );
    // Sin logo, la inicial con su color.
    await waitFor(() => expect(frameKit.noticeMark()).toBe('C'));
  });

  it('receipt-upload-E09: con un ticket leyéndose, el aviso llega por el canal aunque Carlos esté en otra pantalla, una sola vez', async () => {
    const channel = fakeChannel();
    const server = fakeServer({
      'GET /api/home': [200, homeWith([receipt({ id: 'r1', state: 'reading' })])],
      [channelRoute]: channel.route,
      [seenRoute]: [204, null],
    });
    await openSignedIn();
    await frameKit.go('Más');
    await waitFor(() => expect(channel.opened()).toBe(1));
    channel.send('receipt-upload', { notice: savedNotice() });
    channel.send('receipt-upload', { removed: 'r1' });
    await waitFor(() => expect(frameKit.notice()).toBe(saved));
    expect(frameKit.screen()).toBe('Más');
    // El mismo aviso otra vez (Inicio lo trae antes de que el servidor sepa que se vio) no se repite.
    server.set('GET /api/home', [200, homeWith([], [savedNotice()])]);
    await frameKit.go('Inicio');
    await waitFor(() =>
      expect(server.asked().filter((r) => r === 'GET /api/home')).toHaveLength(2),
    );
    expect(server.asked().filter((route) => route === seenRoute)).toHaveLength(1);
  });
});
