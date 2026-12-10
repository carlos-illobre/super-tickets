// Un ticket repetido (03 · R5.3–R5.5, pantalla 4): su tarjeta en Inicio dice de qué compra guardada
// es repetido y abre la pantalla Repetido, con los dos lado a lado, «Ver la anterior», «Reemplazar» y
// «Descartar el nuevo».
import type { DuplicateResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { fakeServer, type Route, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { duplicateKit } from '../../views/standard/receipt-upload/duplicate-kit.ts';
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

const base = '/api/receipt-upload/receipts/r1';
const side = {
  store: 'Diarco Barrio',
  branch: '383 · Av. San Martín 546',
  date: '2026-12-06',
  time: '18:54',
  receiptNumber: '02809-00202637',
  totalCents: 7_708_215,
};
const diarco = { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: 3 } as const;
const answer = (change: Partial<DuplicateResponse> = {}): DuplicateResponse => ({
  id: 'r1',
  read: true,
  previous: { ...side, purchaseId: 'p1', chain: diarco, productCount: 5 },
  next: { ...side, totalCents: 7_583_215 },
  ...change,
});

// Inicio con el repetido; tocar su tarjeta abre la pantalla Repetido.
async function openDuplicate(ticket: Route = [200, answer()], routes: Routes = {}) {
  const server = fakeServer({
    'GET /api/home': [200, homeWith([receipt({ state: 'duplicate', duplicate: previous })])],
    [`GET ${base}/duplicate`]: ticket,
    ...routes,
  });
  await openSignedIn();
  await waitFor(() => expect(pendingKit.titles()).toHaveLength(1));
  await pendingKit.open();
  await screen.findByRole('main', { name: 'Ticket repetido' });
  return server;
}

const ready = () => waitFor(() => expect(duplicateKit.rows()).toHaveLength(5));

describe('la pantalla Repetido', () => {
  it('receipt-upload-E48: la compra guardada y el ticket nuevo lado a lado, con lo distinto marcado', async () => {
    await openDuplicate();
    await ready();
    expect(duplicateKit.status()).toBe(
      'Ya cargaste este ticketDiarco Barrio · 06/12 · $ 77.082,15',
    );
    expect(duplicateKit.rows()).toEqual([
      ['Comercio', 'Diarco Barrio', 'Diarco Barrio', null],
      ['Sucursal', '383 · Av. San Martín 546', '383 · Av. San Martín 546', null],
      ['Fecha', '06/12/2026 · 18:54', '06/12/2026 · 18:54', null],
      ['Comprobante', '02809-00202637', '02809-00202637', null],
      ['Total', '$ 77.082,15', '$ 75.832,15', 'dif'],
    ]);
    expect(duplicateKit.hints()).toHaveLength(1);
    // stores-R1.6: el logo chico al lado del comercio, de los dos lados.
    expect(duplicateKit.marks()).toEqual(['logo diarco', 'logo diarco']);
  });

  it('stores-R1.6: un comercio sin logo, con su inicial; el ticket nuevo de otro nombre, sin marca', async () => {
    const coto = { name: 'Coto', logo: null, initial: 'C', color: 2 };
    await openDuplicate([
      200,
      answer({
        previous: { ...side, store: 'Coto', purchaseId: 'p1', chain: coto, productCount: 5 },
        next: { ...side, store: 'COTO CICSA' },
      }),
    ]);
    await ready();
    expect(duplicateKit.rows()[0]).toEqual(['Comercio', 'Coto', 'COTO CICSA', 'dif']);
    expect(duplicateKit.marks()).toEqual(['C', null]);
  });

  it('receipt-upload-E24: uno reconocido por el QR dice que no se paga la lectura y lo que no se leyó', async () => {
    await openDuplicate([
      200,
      answer({
        read: false,
        next: {
          ...side,
          branch: null,
          time: null,
          receiptNumber: null,
          store: null,
          totalCents: null,
        },
        previous: { ...side, purchaseId: 'p1', chain: diarco, productCount: 1 },
      }),
    ]);
    await ready();
    expect(screen.getByRole('button', { name: 'Ver la anterior · 1 producto' })).toBeTruthy();
    expect(duplicateKit.rows()).toEqual([
      ['Comercio', 'Diarco Barrio', 'todavía sin leer', 'na'],
      ['Sucursal', '383 · Av. San Martín 546', 'todavía sin leer', 'na'],
      ['Fecha', '06/12/2026 · 18:54', '06/12/2026', null],
      ['Comprobante', '02809-00202637', 'sin número', 'dif'],
      ['Total', '$ 77.082,15', 'todavía sin leer', 'na'],
    ]);
    expect(duplicateKit.marks()).toEqual(['logo diarco', null]);
    expect(duplicateKit.hints()[0]).toBe(
      'Se reconoció por el QR, antes de leerlo: esta lectura no se paga.',
    );
  });

  it('el ticket nuevo sin sucursal ni hora lo dice; si la guardada ya no está, también', async () => {
    await openDuplicate([
      200,
      answer({ previous: null, next: { ...side, branch: null, time: null } }),
    ]);
    await ready();
    expect(duplicateKit.status()).toBe('Ya cargaste este ticketLa compra guardada ya no está');
    expect(duplicateKit.rows()[1]).toEqual(['Sucursal', '—', 'sin sucursal', 'dif']);
    expect(duplicateKit.rows()[2]).toEqual(['Fecha', '—', '06/12/2026 · —', 'dif']);
    expect(duplicateKit.canSeePrevious()).toBe(false);
    expect(duplicateKit.marks()).toEqual([null, null]);
  });

  it('el ticket nuevo leído sin fecha dice que no se leyó', async () => {
    await openDuplicate([200, answer({ next: { ...side, date: null } })]);
    await ready();
    expect(duplicateKit.rows()[2]).toEqual([
      'Fecha',
      '06/12/2026 · 18:54',
      'todavía sin leer',
      'na',
    ]);
  });

  it('«Ver la anterior» abre la compra guardada', async () => {
    await openDuplicate();
    await ready();
    await duplicateKit.seePrevious();
    expect(location.pathname).toBe('/purchases/p1');
  });

  it('si no se pudo traer, «Reintentar»; si ya no está en curso, lo dice', async () => {
    const server = await openDuplicate([500, { error: 'unexpected' }]);
    await waitFor(() =>
      expect(duplicateKit.message()).toBe('No se pudo traer el ticket. Revisá la conexión.'),
    );
    server.set(`GET ${base}/duplicate`, [409, { error: 'not-duplicate' }]);
    await duplicateKit.retry();
    await waitFor(() => expect(duplicateKit.message()).toBe('Este ticket ya no está en curso'));
  });
});

describe('elegir', () => {
  it('receipt-upload-E25: «Reemplazar» sigue con el nuevo y vuelve a Inicio', async () => {
    const server = await openDuplicate([200, answer()], {
      [`POST ${base}/replace`]: [204, null],
      'GET /api/receipt-upload/pending': [
        200,
        { receipts: [receipt({ state: 'reading' })], notices: [] },
      ],
    });
    await ready();
    await duplicateKit.replace();
    await waitFor(() => expect(location.pathname).toBe('/'));
    expect(server.calls.some((call) => call.route === `POST ${base}/replace`)).toBe(true);
  });

  it('receipt-upload-E26: «Descartar el nuevo» lo borra sin pedir otra confirmación', async () => {
    const server = await openDuplicate([200, answer()], {
      [`DELETE ${base}`]: [204, null],
      'GET /api/receipt-upload/pending': [200, { receipts: [], notices: [] }],
    });
    await ready();
    await duplicateKit.discardNew();
    await waitFor(() => expect(location.pathname).toBe('/'));
    expect(server.calls.some((call) => call.route === `DELETE ${base}`)).toBe(true);
  });

  it('si no se pudo, lo dice y queda en la pantalla', async () => {
    await openDuplicate([200, answer()], {
      [`POST ${base}/replace`]: [500, { error: 'unexpected' }],
      [`DELETE ${base}`]: [500, { error: 'unexpected' }],
    });
    await ready();
    await duplicateKit.replace();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo reemplazar. Revisá la conexión.'),
    );
    await duplicateKit.discardNew();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo descartar. Revisá la conexión.'),
    );
    expect(location.pathname).toBe('/duplicate/r1');
  });

  it('abierto sin conexión, lo trae cuando vuelve', async () => {
    const server = fakeServer({
      'GET /api/home': [200, homeWith([receipt({ state: 'duplicate', duplicate: previous })])],
      [`GET ${base}/duplicate`]: [200, answer()],
    });
    await openSignedIn();
    await waitFor(() => expect(pendingKit.titles()).toHaveLength(1));
    server.goOffline();
    await pendingKit.open();
    await screen.findByRole('main', { name: 'Ticket repetido' });
    expect(server.asked()).not.toContain(`GET ${base}/duplicate`);
    server.goOnline();
    await ready();
  });

  it('sin conexión se mira pero no se elige', async () => {
    const server = await openDuplicate();
    await ready();
    expect(duplicateKit.canAct()).toBe(true);
    server.goOffline();
    await waitFor(() => expect(duplicateKit.canAct()).toBe(false));
    expect(duplicateKit.hints().at(-1)).toBe('Sin conexión se puede mirar, pero no elegir.');
  });
});
