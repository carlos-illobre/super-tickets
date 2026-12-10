// Los tickets por mail en Inicio (03 · R2.6, R3.4, R3.6): llegan con la aplicación cerrada, así que al
// abrirla un aviso dice cuántos se guardaron y cuántos quedaron para revisar, repetidos o sin poder
// leerse; un mail que no trae un ticket lo dice, y solo se descarta.
import type { Notice } from '@super-tickets/shared/contracts/receipt-upload';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt, savedNotice } from '../../testing/receipts.ts';
import { fakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const seenRoute = 'POST /api/receipt-upload/notices/seen';

const mail = (id: string, kind: Exclude<Notice['kind'], 'saved'>): Notice => ({ id, kind });

async function openWith(notices: Notice[]) {
  fakeServer({ 'GET /api/home': [200, homeWith([], notices)], [seenRoute]: [204, null] });
  await openSignedIn();
  await waitFor(() => expect(frameKit.notice()).not.toBeNull());
  return frameKit.notice();
}

describe('los avisos de los tickets por mail', () => {
  it('receipt-upload-E10: uno solo guardado dice qué se guardó, con «Ver»', async () => {
    expect(await openWith([savedNotice()])).toMatch(/^Guardada: Diarco Barrio/);
    expect(frameKit.noticeAction()).toBe('Ver');
  });

  it('R2.6: «Se guardaron 2 tickets · 1 para revisar», sin «Ver»', async () => {
    const notices = [
      savedNotice(),
      savedNotice({ id: 'n2', purchaseId: 'p2' }),
      mail('n3', 'to-review'),
    ];
    expect(await openWith(notices)).toBe('Se guardaron 2 tickets · 1 para revisar');
    expect(frameKit.noticeAction()).toBeNull();
  });

  it('sin ninguno guardado, cuántos llegaron por mail', async () => {
    expect(await openWith([mail('n1', 'to-review')])).toBe(
      'Llegó 1 ticket por mail · 1 para revisar',
    );
  });

  it('receipt-upload-E34: cada uno sigue su camino: guardado, repetido o sin poder leerse', async () => {
    const notices = [
      savedNotice(),
      mail('n2', 'duplicate'),
      mail('n3', 'failed'),
      mail('n4', 'failed'),
    ];
    expect(await openWith(notices)).toBe('Se guardó 1 ticket · 1 repetido · 2 no se pudieron leer');
  });

  it('varios sin guardar: los repetidos y el que no se pudo leer', async () => {
    const notices = [mail('n1', 'duplicate'), mail('n2', 'duplicate'), mail('n3', 'failed')];
    expect(await openWith(notices)).toBe(
      'Llegaron 3 tickets por mail · 2 repetidos · 1 no se pudo leer',
    );
  });
});

describe('un mail que no es un ticket (03 · R3.6)', () => {
  it('receipt-upload-E15: «No se pudo leer este ticket: el mail no trae un ticket», solo con «Descartar»', async () => {
    fakeServer({
      'GET /api/home': [
        200,
        homeWith([receipt({ state: 'failed', failure: 'not-a-receipt', source: 'mail' })]),
      ],
    });
    await openSignedIn();
    await waitFor(() => expect(pendingKit.cards()).toHaveLength(1));
    expect(pendingKit.cards().map(({ title, buttons }) => [title, ...buttons])).toEqual([
      ['No se pudo leer este ticket: el mail no trae un ticket', 'Descartar'],
    ]);
  });
});
