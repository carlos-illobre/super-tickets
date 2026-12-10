// Unir dos sucursales desde el servidor (05 · R2.5; E08, E12): las compras de las dos quedan en una,
// con el nombre elegido, y desde entonces reconoce los números y las direcciones de las dos. Se
// controla en el servidor: del mismo comercio, dos distintas, y el nombre de una de ellas.
import { purchaseDetail } from '@super-tickets/shared/contracts/purchases';
import {
  mergeBranchesResult,
  storeDetail,
  storeList,
} from '@super-tickets/shared/contracts/stores';
import { describe, expect, it } from 'vitest';
import { milk, oneLine, stores } from '../../testing/products.ts';
import { purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const detailOf = async (tools: Tools, name: string) => {
  const found = storeList
    .parse(await (await tools.get('/api/stores')).json())
    .stores.find((each) => each.name === name);
  return storeDetail.parse(await (await tools.get(`/api/stores/${found?.id}`)).json());
};

const branchOf = async (tools: Tools, purchaseId: string) =>
  purchaseDetail.parse(await (await tools.get(`/api/purchases/${purchaseId}`)).json()).branch;

// Sin número: la reconoce su dirección (R2.2).
const rivadavia = { number: null, address: 'Av. Rivadavia 100' };
const sanMartin = '383 · Av. San Martín 546';

const saved = async (tools: Tools, read: ReturnType<typeof oneLine>) =>
  ((await tools.save(read)) as { purchaseId: string }).purchaseId;

// Diarco Barrio con dos compras en San Martín y una en Rivadavia, que son el mismo local.
async function twoBranches() {
  const tools = await purchasesServer();
  const first = await saved(tools, oneLine(milk, { date: '2026-11-02' }));
  await saved(tools, oneLine(milk, { date: '2026-11-20' }));
  const other = await saved(tools, { ...oneLine(milk, { date: '2026-12-01' }), branch: rivadavia });
  const { branches } = await detailOf(tools, 'Diarco Barrio');
  const ids = Object.fromEntries(branches.map((each) => [each.name, each.id]));
  return { tools, first, other, ids: ids as Record<string, string> };
}

const merge = (tools: Tools, body: unknown) =>
  tools.send('POST', '/api/stores/branches/merge', body);

describe('POST /api/stores/branches/merge', () => {
  it('stores-E08: Rivadavia se une con San Martín y queda una sola, con el nombre elegido y las compras de las dos', async () => {
    const { tools, first, other, ids } = await twoBranches();
    const response = await merge(tools, {
      keepId: ids[sanMartin],
      removeId: ids['Av. Rivadavia 100'],
      keepName: 'Av. Rivadavia 100',
    });
    expect(mergeBranchesResult.parse(await response.json()).branch).toEqual({
      id: ids[sanMartin],
      name: 'Av. Rivadavia 100',
      version: 2,
    });
    const { branches } = await detailOf(tools, 'Diarco Barrio');
    expect(branches.map((each) => [each.id, each.name, each.purchaseCount])).toEqual([
      [ids[sanMartin], 'Av. Rivadavia 100', 3],
    ]);
    expect(await branchOf(tools, first)).toBe('Av. Rivadavia 100');
    expect(await branchOf(tools, other)).toBe('Av. Rivadavia 100');
  });

  it('stores-E12: unidas, un ticket con la dirección de una o el número de la otra va a la que quedó', async () => {
    const { tools, ids } = await twoBranches();
    await merge(tools, {
      keepId: ids[sanMartin],
      removeId: ids['Av. Rivadavia 100'],
      keepName: sanMartin,
    });
    const byAddress = await saved(tools, {
      ...oneLine(milk),
      branch: { number: null, address: 'AV RIVADAVIA 100' },
    });
    const bySanMartin = await saved(tools, oneLine(milk));
    for (const id of [byAddress, bySanMartin]) expect(await branchOf(tools, id)).toBe(sanMartin);
    expect((await detailOf(tools, 'Diarco Barrio')).branches).toHaveLength(1);
  });

  it('dos de comercios distintos, la misma dos veces o un nombre que no es de ninguna no se unen; una que no existe no se encuentra', async () => {
    const { tools, ids } = await twoBranches();
    await saved(tools, { ...oneLine(milk, { store: stores.coto }), branch: rivadavia });
    const [coto] = (await detailOf(tools, 'Coto')).branches;
    const keepId = ids[sanMartin] as string;
    const removeId = ids['Av. Rivadavia 100'] as string;
    const tries: [unknown, number][] = [
      [{ keepId, removeId: coto?.id, keepName: sanMartin }, 422],
      [{ keepId, removeId: keepId, keepName: sanMartin }, 422],
      [{ keepId, removeId, keepName: 'Otro nombre' }, 422],
      [{ keepId, removeId: '00000000-0000-4000-8000-000000000000', keepName: sanMartin }, 404],
      [{ keepId, removeId: 'nada', keepName: sanMartin }, 400],
    ];
    for (const [body, status] of tries) expect((await merge(tools, body)).status).toBe(status);
    expect((await detailOf(tools, 'Diarco Barrio')).branches).toHaveLength(2);
  });
});
