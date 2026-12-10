// Unir dos sucursales (05 · R2.5; E08, E14): en la hoja de una sucursal, «Unir con otra sucursal» pide
// la otra, el nombre que queda y la confirmación con la consecuencia; unidas, el comercio se trae como
// quedó. Con una sola sucursal no se ofrece.

import type { StoreDetail } from '@super-tickets/shared/contracts/stores';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { Routes } from '../../testing/server.ts';
import { diarcoDetail, openStores } from '../../testing/stores.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { storeKit, storesKit } from '../../views/standard/stores/stores-kit.ts';

// Quilmes con 4 compras y la Sucursal 0012 con 3 (E14).
const twoBranches = (): StoreDetail => {
  const [quilmes, other] = diarcoDetail().branches as [
    StoreDetail['branches'][number],
    StoreDetail['branches'][number],
  ];
  return diarcoDetail({
    branches: [
      { ...quilmes, purchaseCount: 4 },
      { ...other, purchaseCount: 3 },
    ],
  });
};

const merged = (): StoreDetail => {
  const [quilmes] = twoBranches().branches as [StoreDetail['branches'][number]];
  return diarcoDetail({
    branches: [{ ...quilmes, name: 'Sucursal 0012', purchaseCount: 7, version: 2 }],
  });
};

async function openDiarco(routes: Routes = {}) {
  let shown = twoBranches();
  const server = await openStores({
    'GET /api/stores/diarco': () => [200, shown],
    'POST /api/stores/branches/merge': (body) => {
      shown = merged();
      return [
        200,
        { branch: { id: 'quilmes', name: (body as { keepName: string }).keepName, version: 2 } },
      ];
    },
    ...routes,
  });
  await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
  await storesKit.open('Diarco Barrio');
  await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
  return server;
}

async function untilConfirm() {
  await storeKit.openBranch('Quilmes');
  await storeKit.act('Unir con otra sucursal');
  await storeKit.act('Sucursal 0012');
}

describe('unir dos sucursales', () => {
  it('stores-E14: Quilmes con 4 y la 0012 con 3: se elige la otra, el nombre que queda y se lee «Las 7 compras quedan en una sola sucursal»', async () => {
    const server = await openDiarco();
    await storeKit.openBranch('Quilmes');
    expect(storeKit.actions()).toEqual(['Cambiar nombre', 'Unir con otra sucursal']);
    await storeKit.act('Unir con otra sucursal');
    expect(storeKit.sheet()).toBe('Unir con otra sucursal');
    expect(storeKit.question()).toBe('¿Cuál es el mismo local que «Quilmes»?');
    expect(storeKit.others()).toEqual(['Sucursal 0012']);
    await storeKit.act('Sucursal 0012');
    expect(storeKit.sheet()).toBe('¿Unir las dos sucursales?');
    expect(storeKit.names()).toEqual([
      ['Quilmes', true],
      ['Sucursal 0012', false],
    ]);
    expect(storeKit.consequence()).toBe(
      'Las 7 compras quedan en una sola sucursal. No se pierde ninguna compra. No se pueden separar después.',
    );
    await storeKit.keep('Sucursal 0012');
    expect(storeKit.names()).toEqual([
      ['Quilmes', false],
      ['Sucursal 0012', true],
    ]);
    // stores-E08: confirmada, queda una sola con las compras de las dos.
    await storeKit.act('Unir');
    expect(storeKit.sheet()).toBeNull();
    await waitFor(() =>
      expect(storeKit.branches()).toEqual([['Sucursal 0012', '7 compras · última 06/12']]),
    );
    expect(frameKit.notice()).toBe('Sucursales unidas en «Sucursal 0012»');
    expect(
      server.calls.find((call) => call.route === 'POST /api/stores/branches/merge')?.body,
    ).toEqual({
      keepId: 'quilmes',
      removeId: 'bernal',
      keepName: 'Sucursal 0012',
    });
  });

  it('«Cancelar» no une nada', async () => {
    const server = await openDiarco();
    await untilConfirm();
    await storeKit.act('Cancelar');
    expect(storeKit.sheet()).toBeNull();
    expect(server.calls.some((call) => call.route === 'POST /api/stores/branches/merge')).toBe(
      false,
    );
  });

  it('con una sola sucursal, la hoja solo ofrece «Cambiar nombre»', async () => {
    await openDiarco({ 'GET /api/stores/diarco': [200, merged()] });
    await storeKit.openBranch('Sucursal 0012');
    expect(storeKit.actions()).toEqual(['Cambiar nombre']);
  });

  it('si otro celular ya la cambió, lo dice y se trae como quedó; si no se pudo, lo dice', async () => {
    let calls = 0;
    await openDiarco({
      'POST /api/stores/branches/merge': () => {
        calls += 1;
        return calls === 1 ? [404, { error: 'not-found' }] : [500, { error: 'unexpected' }];
      },
    });
    await untilConfirm();
    await storeKit.act('Unir');
    await waitFor(() =>
      expect(frameKit.notice()).toBe('Cambió en otro celular: se ve como quedó.'),
    );
    await untilConfirm();
    await storeKit.act('Unir');
    await waitFor(() => expect(frameKit.notice()).toBe('No se pudo unir. Revisá la conexión.'));
  });
});
