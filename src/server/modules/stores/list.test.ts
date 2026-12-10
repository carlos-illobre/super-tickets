// Comercios desde el servidor (05 · pantallas 1 y 2; R1.1, R1.7; E01, E02, E07, E18, E21): los que
// tienen compras, por nombre, con su marca, cuántas compras y la última; un comercio con su CUIT, sus
// cadenas y sus sucursales, y las compras sin sucursal.
import { storeDetail, storeList } from '@super-tickets/shared/contracts/stores';
import { describe, expect, it } from 'vitest';
import { milk, oneLine, stores } from '../../testing/products.ts';
import { purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const list = async (tools: Tools) => storeList.parse(await (await tools.get('/api/stores')).json());

const detailOf = async (tools: Tools, name: string) => {
  const found = (await list(tools)).stores.find((each) => each.name === name);
  return storeDetail.parse(await (await tools.get(`/api/stores/${found?.id}`)).json());
};

const jumboRetail = '30708772964';

describe('GET /api/stores', () => {
  it('sin compras no hay comercios', async () => {
    expect((await list(await purchasesServer())).stores).toEqual([]);
  });

  it('stores-E01, E02, E18: Diarco Barrio y un Diarco mayorista son un comercio; Coto va con su «C»; por nombre, con cuántas compras y la última', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk, { date: '2026-11-02' }));
    await tools.save({
      ...oneLine(milk, {
        date: '2026-12-01',
        store: { tradeName: 'Diarco', taxId: '30607371799' },
      }),
      branch: { number: '12', address: 'Av. Rivadavia 100' },
    });
    await tools.save(oneLine(milk, { store: stores.coto, date: '2026-10-05' }));
    const { today, stores: rows } = await list(tools);
    expect(today).toBe('2026-12-08');
    expect(rows).toEqual([
      {
        id: expect.any(String),
        name: 'Coto',
        mark: { name: 'Coto', logo: null, initial: 'C', color: expect.any(Number) },
        purchaseCount: 1,
        lastPurchaseDate: '2026-10-05',
      },
      {
        id: expect.any(String),
        name: 'Diarco Barrio',
        mark: { name: 'Diarco Barrio', logo: 'diarco', initial: 'D', color: expect.any(Number) },
        purchaseCount: 2,
        lastPurchaseDate: '2026-12-01',
      },
    ]);
    const detail = await detailOf(tools, 'Diarco Barrio');
    expect(detail.store).toMatchObject({
      taxId: '30607371799',
      chains: ['Diarco', 'Diarco Barrio'],
      version: 1,
    });
    expect(
      detail.branches.map((each) => [each.name, each.purchaseCount, each.lastPurchaseDate]),
    ).toEqual([
      ['12 · Av. Rivadavia 100', 1, '2026-12-01'],
      ['383 · Av. San Martín 546', 1, '2026-11-02'],
    ]);
    expect(detail.withoutBranchCount).toBe(0);
  });

  it('stores-E21: una compra en Disco y otra en Jumbo son un solo comercio, con su CUIT, sus dos compras y sus cadenas', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk, { store: { tradeName: 'Disco', taxId: jumboRetail } }));
    await tools.save(oneLine(milk, { store: { tradeName: 'Jumbo', taxId: jumboRetail } }));
    const { stores: rows } = await list(tools);
    expect(rows.map((each) => [each.name, each.purchaseCount])).toEqual([['Disco', 2]]);
    // stores-E19: el comercio lo creó la compra de Disco, que lleva su logo.
    expect(rows[0]?.mark.logo).toBe('disco');
    const detail = await detailOf(tools, 'Disco');
    expect(detail.store.taxId).toBe(jumboRetail);
    expect(detail.store.chains).toEqual(['Disco', 'Jumbo']);
  });

  it('stores-E07: las compras de tickets que no dicen el local se cuentan sin sucursal', async () => {
    const tools = await purchasesServer();
    await tools.save({
      ...oneLine(milk, { store: stores.bakery }),
      branch: { number: null, address: null },
    });
    await tools.save({
      ...oneLine(milk, { store: stores.bakery }),
      branch: { number: null, address: null },
    });
    const detail = await detailOf(tools, 'Panadería La Espiga');
    expect(detail.branches).toEqual([]);
    expect(detail.withoutBranchCount).toBe(2);
  });

  it('uno que no existe, o un id que no es un id, no se encuentra', async () => {
    const tools = await purchasesServer();
    for (const id of ['00000000-0000-4000-8000-000000000000', 'nada'])
      expect((await tools.get(`/api/stores/${id}`)).status).toBe(404);
  });
});
