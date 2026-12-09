// El avance de la lectura en Inicio (03 · R2.9, E43; ADR-017): mientras un ticket se lee, el canal en
// tiempo real trae cada paso y cómo terminó; sin nada que esperar, no se abre.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { fakeChannel, fakeServer } from '../../testing/server.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';
import { signInKit } from '../../views/standard/sign-in/sign-in-kit.ts';

const channelRoute = 'GET /api/realtime?topics=receipt-upload';

async function openReading(receipts = [receipt({ id: 'r1', state: 'reading' })]) {
  const channel = fakeChannel();
  const server = fakeServer({
    'GET /api/home': [200, homeWith(receipts)],
    [channelRoute]: channel.route,
  });
  await openSignedIn();
  await waitFor(() => expect(pendingKit.titles().length).toBe(receipts.length));
  return { channel, server };
}

describe('el avance de la lectura', () => {
  it('receipt-upload-E43: cada paso terminado se tilda y, al terminar, queda para revisar', async () => {
    const { channel } = await openReading();
    await waitFor(() => expect(channel.opened()).toBe(1));
    channel.send('receipt-upload', {
      receipt: receipt({ id: 'r1', stepsDone: ['store-and-date'] }),
    });
    await waitFor(() =>
      expect(pendingKit.cards()[0]?.steps).toEqual([
        'Comercio y fecha (done)',
        'Productos y descuentos (now)',
        'Comprobar el total (next)',
      ]),
    );
    // Lo que no tiene la forma del tema no cambia nada.
    channel.send('receipt-upload', { otra: 'cosa' });
    channel.send('receipt-upload', {
      receipt: receipt({
        id: 'r1',
        state: 'to-review',
        store: 'Diarco Barrio',
        totalCents: 7708215,
      }),
    });
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Para revisar']));
  });

  it('un ticket nuevo aparece arriba y uno descartado en otro lado se va', async () => {
    const { channel } = await openReading();
    await waitFor(() => expect(channel.opened()).toBe(1));
    channel.send('receipt-upload', {
      receipt: receipt({ id: 'r2', state: 'failed', failure: 'timeout' }),
    });
    await waitFor(() =>
      expect(pendingKit.titles()).toEqual(['No se pudo leer: tardó demasiado', 'Leyendo…']),
    );
    channel.send('receipt-upload', {
      receipt: receipt({ id: 'r1', stepsDone: ['store-and-date'] }),
    });
    await waitFor(() =>
      expect(pendingKit.cards().find((card) => card.title === 'Leyendo…')?.steps[0]).toBe(
        'Comercio y fecha (done)',
      ),
    );
    channel.send('receipt-upload', { removed: 'r1' });
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo leer: tardó demasiado']));
  });

  it('sin nada mandándose ni leyéndose, no abre el canal', async () => {
    const { server } = await openReading([receipt({ state: 'to-review' })]);
    expect(server.asked()).not.toContain(channelRoute);
  });

  it('si el servidor no acepta el canal por otra cosa, no insiste y sigue en Inicio', async () => {
    const server = fakeServer({
      'GET /api/home': [200, homeWith([receipt()])],
      [channelRoute]: [400, { error: 'bad-request' }],
    });
    await openSignedIn();
    await waitFor(() => expect(server.asked()).toContain(channelRoute));
    expect(signInKit.isShown()).toBe(false);
  });

  it('si el servidor dice que la sesión se cerró, muestra la entrada', async () => {
    fakeServer({
      'GET /api/home': [200, homeWith([receipt()])],
      [channelRoute]: [401, { error: 'session-closed' }],
    });
    await openSignedIn();
    await waitFor(() => expect(signInKit.isShown()).toBe(true));
  });
});
