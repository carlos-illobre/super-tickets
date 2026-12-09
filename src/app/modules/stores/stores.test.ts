// Comercios y un comercio (05 · pantallas 1 y 2; E01, E02, E07, E18, E21): se abren desde Más; cada
// comercio con su marca, cuántas compras y la última; uno con su CUIT, sus cadenas y sus sucursales.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { cotoRow, diarcoDetail, diarcoRow, openStores } from '../../testing/stores.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { storeKit, storesKit } from '../../views/standard/stores/stores-kit.ts';

describe('Comercios', () => {
  it('stores-pantalla-1: Más → Comercios los muestra por nombre, con su marca, cuántas compras y la última', async () => {
    await openStores();
    await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
    expect(location.pathname).toBe('/stores');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Más');
    expect(storesKit.rows()).toEqual([
      ['C', 'Coto', '1 compra · última 20/11'],
      ['D', 'Diarco Barrio', '4 compras · última 06/12'],
    ]);
  });

  it('stores-E17: Diarco renombrado «Mi mayorista» sigue con el logo de Diarco, en la lista y en su detalle', async () => {
    const logo = { name: 'Mi mayorista', logo: 'diarco' as const, initial: 'M', color: 3 };
    await openStores({
      'GET /api/stores': [
        200,
        { today: '2026-12-08', stores: [diarcoRow({ name: 'Mi mayorista', mark: logo })] },
      ],
      'GET /api/stores/diarco': [
        200,
        diarcoDetail({ store: { ...diarcoDetail().store, name: 'Mi mayorista', mark: logo } }),
      ],
    });
    await waitFor(() => expect(storesKit.rows()).toHaveLength(1));
    expect(storesKit.rows()[0]?.[0]).toBe('logo diarco');
    await storesKit.open('Mi mayorista');
    await waitFor(() => expect(storeKit.name()).toBe('Mi mayorista'));
    expect(storeKit.mark()).toBe('logo diarco');
  });

  it('sin ningún comercio, dice que aparecen solos y ofrece «Cargar ticket»', async () => {
    await openStores({ 'GET /api/stores': [200, { today: '2026-12-08', stores: [] }] });
    await waitFor(() =>
      expect(storesKit.message()).toBe('Los comercios aparecen solos cuando cargás un ticket'),
    );
    await frameKit.act('Cargar ticket');
    expect(location.pathname).toBe('/camera');
  });

  it('si no se pudo traer, «Reintentar» la trae; «Volver» vuelve a Más', async () => {
    let calls = 0;
    await openStores({
      'GET /api/stores': () => {
        calls += 1;
        return calls === 1
          ? [500, { error: 'unexpected' }]
          : [200, { today: '2026-12-08', stores: [diarcoRow()] }];
      },
    });
    await waitFor(() =>
      expect(storesKit.message()).toBe('No se pudo traer los comercios. Revisá la conexión.'),
    );
    await storesKit.retry();
    await waitFor(() => expect(storesKit.rows()).toHaveLength(1));
    await storesKit.back();
    expect(frameKit.screen()).toBe('Más');
  });
});

describe('Un comercio', () => {
  it('stores-E01-E07: Diarco Barrio con su CUIT, sus sucursales por nombre y la compra sin sucursal', async () => {
    await openStores();
    await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
    await storesKit.open('Diarco Barrio');
    await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
    expect(location.pathname).toBe('/stores/diarco');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Más');
    expect(storeKit.title()).toBe('Diarco Barrio');
    expect(storeKit.mark()).toBe('D');
    expect(storeKit.taxId()).toBe('30-60737179-9');
    expect(storeKit.chains()).toBeNull();
    expect(storeKit.branches()).toEqual([
      ['Quilmes', '3 compras · última 06/12'],
      ['Sucursal 0012', '1 compra · última 15/10'],
    ]);
    expect(storeKit.notes()).toEqual(['1 compra sin sucursal: el ticket no decía el local.']);
  });

  it('stores-E21: Disco y Jumbo son un solo comercio, con sus cadenas debajo del nombre', async () => {
    await openStores({
      'GET /api/stores': [200, { today: '2026-12-08', stores: [diarcoRow({ id: 'jumbo' })] }],
      'GET /api/stores/jumbo': [
        200,
        diarcoDetail({
          store: {
            id: 'jumbo',
            name: 'Disco',
            taxId: '30708772964',
            mark: { name: 'Disco', logo: null, initial: 'D', color: 5 },
            chains: ['Disco', 'Jumbo'],
            version: 1,
          },
          withoutBranchCount: 2,
        }),
      ],
    });
    await waitFor(() => expect(storesKit.rows()).toHaveLength(1));
    await storesKit.open('Diarco Barrio');
    await waitFor(() => expect(storeKit.name()).toBe('Disco'));
    expect(storeKit.taxId()).toBe('30-70877296-4');
    expect(storeKit.chains()).toBe('Disco · Jumbo');
    expect(storeKit.notes()).toEqual(['2 compras sin sucursal: el ticket no decía el local.']);
  });

  it('stores-E18: Coto, sin CUIT y sin sucursales, dice «Sin CUIT» y que sus tickets no dicen el local', async () => {
    await openStores({
      'GET /api/stores/coto': [
        200,
        diarcoDetail({
          store: {
            id: 'coto',
            name: 'Coto',
            taxId: null,
            mark: cotoRow().mark,
            chains: ['Coto'],
            version: 1,
          },
          branches: [],
          withoutBranchCount: 0,
        }),
      ],
    });
    await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
    await storesKit.open('Coto');
    await waitFor(() => expect(storeKit.name()).toBe('Coto'));
    expect(storeKit.mark()).toBe('C');
    expect(storeKit.taxId()).toBe('Sin CUIT');
    expect(storeKit.branches()).toEqual([]);
    expect(storeKit.notes()).toEqual(['Sus tickets no dicen el local.']);
  });

  it('un comercio que ya no existe lo dice; si no se pudo traer, «Reintentar» lo trae', async () => {
    let calls = 0;
    await openStores({
      'GET /api/stores/coto': [404, { error: 'not-found' }],
      'GET /api/stores/diarco': () => {
        calls += 1;
        return calls === 1 ? [500, { error: 'unexpected' }] : [200, diarcoDetail()];
      },
    });
    await waitFor(() => expect(storesKit.rows()).toHaveLength(2));
    await storesKit.open('Coto');
    await waitFor(() =>
      expect(storeKit.message()).toBe('Este comercio ya no existe: se borraron sus compras.'),
    );
    expect(storeKit.title()).toBe('Comercio');
    await storesKit.back();
    await storesKit.open('Diarco Barrio');
    await waitFor(() =>
      expect(storeKit.message()).toBe('No se pudo traer el comercio. Revisá la conexión.'),
    );
    await storeKit.retry();
    await waitFor(() => expect(storeKit.name()).toBe('Diarco Barrio'));
  });
});
