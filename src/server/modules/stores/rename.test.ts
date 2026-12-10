// Cambiar el nombre de un comercio o de una sucursal desde el servidor (05 · R1.3, R1.7, R2.4; E03,
// E04): con la versión que se vio; el nombre nuevo se ve en sus compras, vuelve el cambio inverso para
// «Deshacer», y ningún ticket nuevo se lo vuelve a cambiar.
import { purchaseDetail } from '@super-tickets/shared/contracts/purchases';
import {
  renameBranchResult,
  renameStoreResult,
  storeDetail,
  storeList,
} from '@super-tickets/shared/contracts/stores';
import { describe, expect, it } from 'vitest';
import { milk, oneLine } from '../../testing/products.ts';
import { purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const onlyStore = async (tools: Tools) => {
  const [found] = storeList.parse(await (await tools.get('/api/stores')).json()).stores;
  return storeDetail.parse(await (await tools.get(`/api/stores/${found?.id}`)).json());
};

const shownIn = async (tools: Tools, purchaseId: string) => {
  const detail = purchaseDetail.parse(
    await (await tools.get(`/api/purchases/${purchaseId}`)).json(),
  );
  return [detail.store.name, detail.branch];
};

const saved = async (tools: Tools, read = oneLine(milk)) =>
  ((await tools.save(read)) as { purchaseId: string }).purchaseId;

const jumboRetail = '30708772964';

describe('PATCH /api/stores/:id', () => {
  it('stores-E03: «Diarco Barrio» pasa a «Diarco» en todas sus compras, con el cambio inverso para «Deshacer»', async () => {
    const tools = await purchasesServer();
    const purchaseId = await saved(tools);
    const { store } = await onlyStore(tools);
    const response = await tools.send('PATCH', `/api/stores/${store.id}`, {
      name: '  Diarco ',
      version: 1,
    });
    const result = renameStoreResult.parse(await response.json());
    expect(result).toEqual({
      store: { id: store.id, name: 'Diarco', version: 2 },
      undo: { name: 'Diarco Barrio', version: 2 },
    });
    expect(await shownIn(tools, purchaseId)).toEqual(['Diarco', '383 · Av. San Martín 546']);
    // «Deshacer» manda el cambio inverso.
    await tools.send('PATCH', `/api/stores/${store.id}`, result.undo);
    expect(await shownIn(tools, purchaseId)).toEqual(['Diarco Barrio', '383 · Av. San Martín 546']);
  });

  it('stores-E04: renombrado «Diarco», otro ticket de Diarco Barrio no se lo cambia', async () => {
    const tools = await purchasesServer();
    await saved(tools, oneLine(milk, { date: '2026-11-02' }));
    const { store } = await onlyStore(tools);
    await tools.send('PATCH', `/api/stores/${store.id}`, { name: 'Diarco', version: 1 });
    const purchaseId = await saved(tools);
    expect((await shownIn(tools, purchaseId))[0]).toBe('Diarco');
    expect((await onlyStore(tools)).store).toMatchObject({ id: store.id, name: 'Diarco' });
  });

  it('R1.7: Disco renombrado «Mi súper» cambia sus compras de Disco; las de Jumbo siguen diciendo «Jumbo»', async () => {
    const tools = await purchasesServer();
    const disco = await saved(
      tools,
      oneLine(milk, { store: { tradeName: 'Disco', taxId: jumboRetail } }),
    );
    const jumbo = await saved(
      tools,
      oneLine(milk, { store: { tradeName: 'Jumbo', taxId: jumboRetail } }),
    );
    const { store } = await onlyStore(tools);
    await tools.send('PATCH', `/api/stores/${store.id}`, { name: 'Mi súper', version: 1 });
    expect((await shownIn(tools, disco))[0]).toBe('Mi súper');
    expect((await shownIn(tools, jumbo))[0]).toBe('Jumbo');
    expect((await onlyStore(tools)).store.chains).toEqual(['Jumbo', 'Mi súper']);
  });

  it('con otra versión, vacío, de más de 80 o uno que no existe, no lo cambia', async () => {
    const tools = await purchasesServer();
    await saved(tools);
    const { store } = await onlyStore(tools);
    const patch = (id: string, body: unknown) => tools.send('PATCH', `/api/stores/${id}`, body);
    expect((await patch(store.id, { name: 'Diarco', version: 7 })).status).toBe(409);
    expect((await patch(store.id, { name: '  ', version: 1 })).status).toBe(400);
    expect((await patch(store.id, { name: 'x'.repeat(81), version: 1 })).status).toBe(400);
    expect(
      (await patch('00000000-0000-4000-8000-000000000000', { name: 'Diarco', version: 1 })).status,
    ).toBe(404);
    expect((await patch('nada', { name: 'Diarco', version: 1 })).status).toBe(404);
    expect((await onlyStore(tools)).store.name).toBe('Diarco Barrio');
  });
});

describe('PATCH /api/stores/branches/:id', () => {
  it('R2.4: «383 · Av. San Martín 546» pasa a «San Martín» en sus compras, con «Deshacer»; otro ticket del local no se lo cambia', async () => {
    const tools = await purchasesServer();
    const purchaseId = await saved(tools, oneLine(milk, { date: '2026-11-02' }));
    const [branch] = (await onlyStore(tools)).branches;
    const response = await tools.send('PATCH', `/api/stores/branches/${branch?.id}`, {
      name: 'San Martín',
      version: 1,
    });
    const result = renameBranchResult.parse(await response.json());
    expect(result).toEqual({
      branch: { id: branch?.id, name: 'San Martín', version: 2 },
      undo: { name: '383 · Av. San Martín 546', version: 2 },
    });
    expect(await shownIn(tools, purchaseId)).toEqual(['Diarco Barrio', 'San Martín']);
    expect(await shownIn(tools, await saved(tools))).toEqual(['Diarco Barrio', 'San Martín']);
    await tools.send('PATCH', `/api/stores/branches/${branch?.id}`, result.undo);
    expect(await shownIn(tools, purchaseId)).toEqual(['Diarco Barrio', '383 · Av. San Martín 546']);
  });

  it('con otra versión o una que no existe, no la cambia', async () => {
    const tools = await purchasesServer();
    await saved(tools);
    const [branch] = (await onlyStore(tools)).branches;
    const patch = (id: string, version: number) =>
      tools.send('PATCH', `/api/stores/branches/${id}`, { name: 'San Martín', version });
    expect((await patch(branch?.id as string, 3)).status).toBe(409);
    expect((await patch('00000000-0000-4000-8000-000000000000', 1)).status).toBe(404);
  });
});
