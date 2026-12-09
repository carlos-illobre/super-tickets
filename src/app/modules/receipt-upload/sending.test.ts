// Mandar un ticket (03 · R1.4, R1.7, R1.8; R2.1): se reserva, salen las partes de a una, y si algo
// falla queda «No se pudo mandar el ticket» con sus fotos para «Reintentar».
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { fakeCamera } from '../../testing/camera.ts';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { type FakeServer, fakeServer, type Route } from '../../testing/server.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';
import { cameraKit } from '../../views/standard/receipt-upload/camera-kit.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const base = '/api/receipt-upload';
const part = (position: number) => `PUT ${base}/receipts/r1/parts/${position}`;
const reading = receipt({ id: 'r1', state: 'reading', partCount: 1 });

// El servidor que recibe bien el ticket r1, salvo lo que la prueba cambie.
function uploadServer(routes: Record<string, Route> = {}) {
  return fakeServer({
    [`POST ${base}/receipts`]: [200, { id: 'r1', duplicateOf: null }],
    [part(1)]: [204, null],
    [part(2)]: [204, null],
    [part(3)]: [204, null],
    [`GET ${base}/pending`]: [200, { receipts: [reading], notices: [] }],
    ...routes,
  });
}

async function takeAndRead(photos = 1) {
  fakeCamera();
  await openSignedIn({ phone: true });
  await homeKit.upload();
  await cameraKit.waitForOpen();
  await cameraKit.shoot();
  for (let more = 2; more <= photos; more++) {
    await cameraKit.addPart();
    await cameraKit.shoot();
  }
  await cameraKit.read();
}

const sent = (server: FakeServer) =>
  server.calls
    .filter(({ route }) => route.startsWith('PUT '))
    .map(
      ({ route, body }) => `${route.slice(-1)}: ${new TextDecoder().decode(body as Uint8Array)}`,
    );

const hide = (state: 'hidden' | 'visible') => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('mandar un ticket', () => {
  it('receipt-upload-E04: vuelve a Inicio con el ticket «Leyendo…» y se puede cargar otro', async () => {
    const server = uploadServer();
    await takeAndRead();
    expect(homeKit.isOpen()).toBe(true);
    await waitFor(() => expect(server.asked()).toContain(`GET ${base}/pending`));
    expect(server.calls.find(({ route }) => route === `POST ${base}/receipts`)?.body).toEqual({
      partCount: 1,
      qrText: null,
    });
    expect(sent(server)).toEqual(['1: jpeg de foto 1']);
    expect(pendingKit.cards()).toEqual([
      {
        title: 'Leyendo…',
        lines: ['Cargado recién · 1 foto'],
        steps: [
          'Comercio y fecha (now)',
          'Productos y descuentos (next)',
          'Comprobar el total (next)',
        ],
        buttons: [],
      },
    ]);
    expect(homeKit.canUpload()).toBe(true);
  });

  it('receipt-upload-E05: si se corta al mandar, «No se pudo mandar el ticket» y «Reintentar» lo manda de nuevo', async () => {
    const server = uploadServer({
      [part(1)]: 'offline',
      [`POST ${base}/receipts/r1/retry`]: [204, null],
    });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    expect(pendingKit.cards()[0]?.buttons).toEqual(['Reintentar', 'Descartar']);
    server.set(part(1), [204, null]);
    // Sin conexión no se puede reintentar; vuelve la conexión.
    expect(pendingKit.canAct()).toBe(false);
    server.goOnline();
    await waitFor(() => expect(pendingKit.canAct()).toBe(true));
    await pendingKit.retry();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Leyendo…']));
    expect(server.asked()).toContain(`POST ${base}/receipts/r1/retry`);
    expect(sent(server)).toEqual(['1: jpeg de foto 1', '1: jpeg de foto 1']);
  });

  it('si no se pudo reservar, «Reintentar» lo reserva de nuevo', async () => {
    const server = uploadServer({ [`POST ${base}/receipts`]: [500, { error: 'x' }] });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    server.set(`POST ${base}/receipts`, [200, { id: 'r1', duplicateOf: null }]);
    await pendingKit.retry();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Leyendo…']));
    expect(sent(server)).toEqual(['1: jpeg de foto 1']);
  });

  it('si el servidor no acepta reintentar, sigue «No se pudo mandar el ticket»', async () => {
    const server = uploadServer({ [part(1)]: [500, { error: 'x' }] });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    server.set(`POST ${base}/receipts/r1/retry`, [409, { error: 'not-sending' }]);
    await pendingKit.retry();
    await waitFor(() => expect(server.asked()).toContain(`POST ${base}/receipts/r1/retry`));
    expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']);
  });

  it('receipt-upload-E32: «Descartar» uno que no se pudo mandar lo borra también del servidor', async () => {
    const server = uploadServer({
      [part(1)]: [500, { error: 'x' }],
      [`DELETE ${base}/receipts/r1`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [], notices: [] }],
    });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    await pendingKit.discard();
    await pendingKit.confirmDiscard();
    await waitFor(() => expect(pendingKit.cards()).toEqual([]));
    expect(server.asked()).toContain(`DELETE ${base}/receipts/r1`);
  });

  it('uno que ni se llegó a reservar se descarta solo en el celular', async () => {
    const server = uploadServer({
      [`POST ${base}/receipts`]: [500, { error: 'x' }],
      [`GET ${base}/pending`]: [200, { receipts: [], notices: [] }],
    });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    await pendingKit.discard();
    await pendingKit.confirmDiscard();
    await waitFor(() => expect(pendingKit.cards()).toEqual([]));
    expect(server.asked().filter((route) => route.startsWith('DELETE'))).toEqual([]);
  });

  it('si no se pueden traer los tickets en curso, igual se ve «Leyendo…»', async () => {
    uploadServer({ [`GET ${base}/pending`]: [500, { error: 'x' }] });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Leyendo…']));
  });

  it('dos tickets se mandan cada uno por su lado', async () => {
    const server = uploadServer({ [part(1)]: [500, { error: 'x' }] });
    await takeAndRead();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    server.set(`POST ${base}/receipts`, [200, { id: 'r2', duplicateOf: null }]);
    server.set(`PUT ${base}/receipts/r2/parts/1`, [204, null]);
    server.set(`GET ${base}/pending`, [200, { receipts: [receipt({ id: 'r2' })], notices: [] }]);
    await homeKit.upload();
    await cameraKit.waitForOpen();
    await cameraKit.shoot();
    await cameraKit.read();
    await waitFor(() =>
      expect(pendingKit.titles()).toEqual(['Leyendo…', 'No se pudo mandar el ticket']),
    );
  });

  it('receipt-upload-E51: oculta, la parte empezada termina y la que falta sale al volver', async () => {
    const server = uploadServer();
    server.set(part(1), () => {
      hide('hidden');
      return [204, null];
    });
    await takeAndRead(3);
    await waitFor(() => expect(sent(server)).toEqual(['1: jpeg de foto 1']));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(sent(server)).toHaveLength(1);
    expect(pendingKit.cards()[0]?.lines).toEqual(['Cargado recién · 3 fotos']);
    // Otro cambio sin volver a la vista no lo destraba.
    act(() => hide('hidden'));
    expect(sent(server)).toHaveLength(1);
    act(() => hide('visible'));
    await waitFor(() =>
      expect(sent(server)).toEqual(['1: jpeg de foto 1', '2: jpeg de foto 2', '3: jpeg de foto 3']),
    );
  });

  it('receipt-upload-E52: al abrir, uno que quedó mandándose pide sacar las fotos de nuevo', async () => {
    fakeServer({
      'GET /api/home': [200, homeWith([receipt({ id: 'r9', state: 'sending', partCount: 2 })])],
    });
    await openSignedIn();
    await waitFor(() =>
      expect(pendingKit.titles()).toEqual([
        'Se cerró la aplicación antes de mandar las fotos: sacá las fotos de nuevo',
      ]),
    );
    expect(pendingKit.cards()[0]?.buttons).toEqual(['Descartar']);
  });
});
