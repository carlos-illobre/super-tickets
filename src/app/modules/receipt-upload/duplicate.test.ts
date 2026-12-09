// Un ticket repetido (03 · R5): su tarjeta en Inicio dice de qué compra guardada es repetido.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { fakeServer } from '../../testing/server.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const previous = {
  purchaseId: 'p1',
  store: 'Diarco Barrio',
  date: '2026-12-06',
  totalCents: 7_708_215,
};

describe('la tarjeta de un repetido', () => {
  it('receipt-upload-E24: dice «Repetido: Diarco Barrio · 06/12 · $ 77.082,15»', async () => {
    fakeServer({
      'GET /api/home': [
        200,
        homeWith([
          receipt({ state: 'duplicate', duplicate: previous }),
          receipt({ id: 'r2', state: 'duplicate', createdAt: '2026-01-01T10:00:00Z' }),
        ]),
      ],
    });
    await openSignedIn();
    await waitFor(() =>
      expect(pendingKit.titles()).toEqual([
        'Repetido: Diarco Barrio · 06/12 · $ 77.082,15',
        // Si la compra guardada ya no está.
        'Repetido',
      ]),
    );
  });
});
