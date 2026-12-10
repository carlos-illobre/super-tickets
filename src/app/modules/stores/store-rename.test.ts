// Cambiar el nombre de un comercio o de una sucursal (05 · R1.3, R2.4; E03): tocar el nombre abre su
// hoja; tocar una sucursal abre la suya, con «Cambiar nombre». «Listo» lo manda con la versión que se
// ve, se ve como quedó y aparece «Deshacer»; si otro celular lo cambió, se trae como quedó. Sin
// conexión no se cambia.

import type { StoreDetail } from '@super-tickets/shared/contracts/stores';
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { FakeServer } from '../../testing/server.ts';
import { diarcoDetail, openStores } from '../../testing/stores.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { storeKit, storesKit } from '../../views/standard/stores/stores-kit.ts';

type Body = { name: string; version: number };

const sent = (server: FakeServer, route: string) =>
  server.calls.filter((call) => call.route === route).map((call) => call.body);

// Diarco Barrio, que cambia de nombre (y su sucursal Quilmes) como en el servidor.
async function openDiarco() {
  let shown = diarcoDetail();
  const server = await openStores({
    'GET /api/stores/diarco': () => [200, shown],
    'PATCH /api/stores/diarco': (body) => {
      const { name, version } = body as Body;
      const before = shown.store.name;
      shown = { ...shown, store: { ...shown.store, name, version: version + 1 } };
      return [
        200,
        {
          store: { id: 'diarco', name, version: version + 1 },
          undo: { name: before, version: version + 1 },
        },
      ];
    },
    'PATCH /api/stores/branches/quilmes': (body) => {
      const { name, version } = body as Body;
      const [quilmes, ...others] = shown.branches as [StoreDetail['branches'][number]];
      shown = { ...shown, branches: [{ ...quilmes, name, version: version + 1 }, ...others] };
      return [
        200,
        {
          branch: { id: 'quilmes', name, version: version + 1 },
          undo: { name: quilmes.name, version: version + 1 },
        },
      ];
    },
  });
  await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
  await storesKit.open('Diarco Barrio');
  await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
  return server;
}

describe('cambiar el nombre de un comercio', () => {
  it('stores-E03: «Diarco Barrio» pasa a «Diarco», aparece «Deshacer» y deshacerlo vuelve el nombre', async () => {
    const server = await openDiarco();
    await storeKit.rename();
    expect(storeKit.sheet()).toBe('Nombre del comercio');
    await storeKit.typeName('Diarco');
    await storeKit.done();
    await waitFor(() => expect(storeKit.name()).toBe('Diarco'));
    expect(storeKit.title()).toBe('Diarco');
    expect(frameKit.notice()).toBe('Nombre cambiado');
    expect(sent(server, 'PATCH /api/stores/diarco')).toEqual([{ name: 'Diarco', version: 1 }]);
    await frameKit.undo();
    await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
    expect(sent(server, 'PATCH /api/stores/diarco')[1]).toEqual({
      name: 'Diarco Barrio',
      version: 2,
    });
  });

  it('si otro celular lo cambió, lo dice y se trae como quedó; si no se pudo, lo dice', async () => {
    let calls = 0;
    const renamed = diarcoDetail({
      store: { ...diarcoDetail().store, name: 'Diarco', version: 2 },
    });
    await openStores({
      'GET /api/stores/diarco': () => [200, calls === 0 ? diarcoDetail() : renamed],
      'PATCH /api/stores/diarco': () => {
        calls += 1;
        return calls === 1 ? [409, { error: 'stale' }] : [500, { error: 'unexpected' }];
      },
    });
    await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
    await storesKit.open('Diarco Barrio');
    await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
    await storeKit.rename();
    await storeKit.typeName('Mi mayorista');
    await storeKit.done();
    await waitFor(() => expect(storeKit.name()).toBe('Diarco'));
    expect(frameKit.notice()).toBe('Cambió en otro celular: se ve como quedó.');
    await storeKit.rename();
    await storeKit.typeName('Mi mayorista');
    await storeKit.done();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo cambiar el nombre. Revisá la conexión.'),
    );
  });

  it('sin conexión se mira, pero ni el nombre ni las sucursales se tocan', async () => {
    const server = await openDiarco();
    act(() => server.goOffline());
    await waitFor(() => expect(storeKit.canRename()).toBe(false));
    expect(storeKit.canOpenBranch('Quilmes')).toBe(false);
  });
});

describe('cambiar el nombre de una sucursal', () => {
  it('R2.4: tocar Quilmes abre su hoja; «Cambiar nombre» la pasa a «Quilmes centro», con «Deshacer»', async () => {
    const server = await openDiarco();
    await storeKit.openBranch('Quilmes');
    expect(storeKit.sheet()).toBe('Quilmes');
    expect(storeKit.actions()).toEqual(['Cambiar nombre', 'Unir con otra sucursal']);
    await storeKit.act('Cambiar nombre');
    expect(storeKit.sheet()).toBe('Nombre de la sucursal');
    await storeKit.typeName('Quilmes centro');
    await storeKit.done();
    await waitFor(() => expect(storeKit.branches()[0]?.[0]).toBe('Quilmes centro'));
    expect(sent(server, 'PATCH /api/stores/branches/quilmes')).toEqual([
      { name: 'Quilmes centro', version: 1 },
    ]);
    await frameKit.undo();
    await waitFor(() => expect(storeKit.branches()[0]?.[0]).toBe('Quilmes'));
  });

  it('tocar afuera de la hoja de la sucursal la cierra', async () => {
    await openDiarco();
    await storeKit.openBranch('Quilmes');
    await storeKit.closeSheet();
    expect(storeKit.sheet()).toBeNull();
  });
});
