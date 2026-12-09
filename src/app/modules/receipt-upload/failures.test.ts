// Las lecturas que fallan, en Inicio (02 · R5; 03 · R2.7, R2.8): por qué falló y qué se puede hacer.
// Si fallaron las fotos, «Sacar otra» (solo de la cámara) y «Descartar»; si la lectura no terminó,
// «Reintentar» y «Descartar».
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { fakeCamera } from '../../testing/camera.ts';
import { openSignedIn } from '../../testing/open.ts';
import { homeWith, receipt } from '../../testing/receipts.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { homeKit } from '../../views/standard/app/home-kit.ts';
import { cameraKit } from '../../views/standard/receipt-upload/camera-kit.ts';
import { pendingKit } from '../../views/standard/receipt-upload/pending-kit.ts';

const base = '/api/receipt-upload';
const blurry = receipt({ id: 'r1', state: 'failed', failure: 'blurry', partCount: 2 });
const reading = receipt({ id: 'r1', state: 'reading', partCount: 1 });

async function openWith(receipts: Parameters<typeof homeWith>[0], routes: Routes = {}) {
  const server = fakeServer({ 'GET /api/home': [200, homeWith(receipts)], ...routes });
  fakeCamera();
  await openSignedIn({ phone: true });
  await waitFor(() => expect(pendingKit.titles().length).toBe(receipts.length));
  return server;
}

const card = () => {
  const [first] = pendingKit.cards();
  return [first?.title, ...(first?.buttons ?? [])];
};

const at = (minute: number) => `2026-12-08T15:0${minute}:00.000Z`;

describe('una lectura que falla', () => {
  it('receipt-reader-E22: una foto que no es un ticket: «Sacar otra» y «Descartar»', async () => {
    await openWith([receipt({ state: 'failed', failure: 'not-a-receipt' })]);
    expect(card()).toEqual([
      'No se pudo leer este ticket: la foto no parece un ticket',
      'Sacar otra',
      'Descartar',
    ]);
  });

  it('receipt-reader-E23: una foto borrosa: «Sacar otra» y «Descartar»; si vino por mail, solo «Descartar»', async () => {
    await openWith([
      receipt({ id: 'a', state: 'failed', failure: 'blurry', createdAt: '2026-12-08T12:00:00Z' }),
      receipt({ id: 'b', state: 'failed', failure: 'cut', source: 'mail' }),
    ]);
    expect(pendingKit.cards().map(({ title, buttons }) => [title, ...buttons])).toEqual([
      ['No se pudo leer este ticket: la foto está cortada', 'Descartar'],
      ['No se pudo leer este ticket: la foto está borrosa', 'Sacar otra', 'Descartar'],
    ]);
  });

  it('receipt-upload-E50: un PDF de más de 20 páginas, o de más de 20 MB, solo se descarta', async () => {
    await openWith([
      // La más nueva, arriba.
      receipt({ id: 'a', state: 'failed', failure: 'too-long', source: 'mail', createdAt: at(2) }),
      receipt({ id: 'b', state: 'failed', failure: 'too-large', source: 'mail', createdAt: at(1) }),
    ]);
    expect(pendingKit.cards().map(({ title, buttons }) => [title, ...buttons])).toEqual([
      [
        'No se pudo leer: el PDF tiene más de 20 páginas; mandá solo las páginas del ticket',
        'Descartar',
      ],
      ['No se pudo leer: el PDF pesa más de 20 MB; mandá solo las páginas del ticket', 'Descartar'],
    ]);
  });

  it('receipt-reader-E24: sin saldo, «Reintentar» la vuelve a leer', async () => {
    const server = await openWith([receipt({ state: 'failed', failure: 'no-credit' })], {
      [`POST ${base}/receipts/r1/retry`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [reading], notices: [] }],
    });
    expect(card()).toEqual([
      'No se pudo leer: la cuenta de la IA no tiene saldo: cargale saldo y tocá Reintentar',
      'Reintentar',
      'Descartar',
    ]);
    await pendingKit.retry();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Leyendo…']));
    expect(server.asked()).toContain(`POST ${base}/receipts/r1/retry`);
  });

  it('receipt-reader-E25: la que pasó los 2 minutos se da por fallida, con «Reintentar»', async () => {
    await openWith([receipt({ state: 'failed', failure: 'timeout' })]);
    expect(card()).toEqual(['No se pudo leer: tardó demasiado', 'Reintentar', 'Descartar']);
  });
});

describe('«Sacar otra» (03 · R2.7)', () => {
  it('receipt-upload-E31: las fotos nuevas reemplazan a las del ticket y se lee de nuevo', async () => {
    const server = await openWith([blurry], {
      [`PUT ${base}/receipts/r1/parts`]: [204, null],
      [`PUT ${base}/receipts/r1/parts/1`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [reading], notices: [] }],
    });
    await pendingKit.another();
    await cameraKit.waitForOpen();
    await cameraKit.shoot();
    await cameraKit.read();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['Leyendo…']));
    expect(
      server.calls.find(({ route }) => route === `PUT ${base}/receipts/r1/parts`)?.body,
    ).toEqual({ partCount: 1, qrText: null });
    expect(server.asked()).toContain(`PUT ${base}/receipts/r1/parts/1`);
    expect(server.asked()).not.toContain(`POST ${base}/receipts`);
  });

  it('receipt-upload-E31: con «Cancelar» el ticket sigue «No se pudo leer» y el siguiente es uno nuevo', async () => {
    const server = await openWith([blurry], {
      [`POST ${base}/receipts`]: [200, { id: 'r2', duplicateOf: null }],
      [`PUT ${base}/receipts/r2/parts/1`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [blurry], notices: [] }],
    });
    await pendingKit.another();
    await cameraKit.waitForOpen();
    await cameraKit.shoot();
    await cameraKit.cancel();
    await waitFor(() => expect(homeKit.isOpen()).toBe(true));
    expect(pendingKit.titles()).toEqual(['No se pudo leer este ticket: la foto está borrosa']);
    await homeKit.upload();
    await cameraKit.waitForOpen();
    await cameraKit.shoot();
    await cameraKit.read();
    await waitFor(() => expect(server.asked()).toContain(`PUT ${base}/receipts/r2/parts/1`));
    expect(server.asked()).not.toContain(`PUT ${base}/receipts/r1/parts`);
  });

  it('si no se pudieron mandar las fotos nuevas, se ve una sola tarjeta y «Descartar» borra el ticket', async () => {
    const server = await openWith([blurry], {
      [`PUT ${base}/receipts/r1/parts`]: [409, { error: 'not-failed' }],
      [`DELETE ${base}/receipts/r1`]: [204, null],
      [`GET ${base}/pending`]: [200, { receipts: [], notices: [] }],
    });
    await pendingKit.another();
    await cameraKit.waitForOpen();
    await cameraKit.shoot();
    await cameraKit.read();
    await waitFor(() => expect(pendingKit.titles()).toEqual(['No se pudo mandar el ticket']));
    await pendingKit.discard();
    await pendingKit.confirmDiscard();
    await waitFor(() => expect(pendingKit.cards()).toEqual([]));
    expect(server.asked()).toContain(`DELETE ${base}/receipts/r1`);
  });
});
