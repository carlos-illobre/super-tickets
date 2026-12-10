// Unir dos productos desde el servidor (06 · R3; E09, E10, E11, E18): con los que se puede unir uno
// (del mismo comercio, sin código de barras) y unir, que pasa las compras al que queda, con su nombre,
// y desde entonces reconoce los códigos de los dos. Se controla en el servidor.
import { inflationSource } from '@super-tickets/shared/contracts/analysis';
import {
  mergeCandidates,
  mergeResult,
  productDetail,
  productList,
} from '@super-tickets/shared/contracts/products';
import { describe, expect, it } from 'vitest';
import { bread, milk, oneLine, stores } from '../../testing/products.ts';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

async function ids(tools: Tools) {
  const { products } = productList.parse(await (await tools.get('/api/products')).json());
  return Object.fromEntries(products.map((each) => [each.name, each.id]));
}

const post = (tools: Tools, body: unknown) =>
  tools.server.request('/api/products/merge', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { Cookie: tools.cookie },
  });

const candidatesOf = async (tools: Tools, id: string) =>
  mergeCandidates
    .parse(await (await tools.get(`/api/products/${id}/merge-candidates`)).json())
    .products.map((each) => each.name);

// El pan de la panadería con el 120 en noviembre a $ 2.000 el kilo y con el 210 en diciembre a $ 2.200.
async function twoBreads() {
  const tools = await purchasesServer();
  await tools.save(
    oneLine(bread('120'), { store: stores.bakery, date: '2026-11-10', unitPriceCents: 200_000 }),
  );
  await tools.save(
    oneLine(bread('210'), { store: stores.bakery, date: '2026-12-02', unitPriceCents: 220_000 }),
  );
  const found = await ids(tools);
  return {
    tools,
    old: found['Pan francés x kg (120)'] as string,
    current: found['Pan francés x kg (210)'] as string,
  };
}

describe('unir dos productos', () => {
  it('products-E09: el pan con el 120 y con el 210 quedan en uno, con el nombre del que se unió, y un ticket nuevo con cualquiera de los dos va a ese', async () => {
    const { tools, old, current } = await twoBreads();
    const response = await post(tools, { keepId: current, removeId: old });
    expect(mergeResult.parse(await response.json()).product).toMatchObject({
      id: current,
      name: 'Pan francés x kg (210)',
      code: '120 · 210',
      codeKind: 'internal-code',
    });
    expect(Object.keys(await ids(tools))).toEqual(['Pan francés x kg (210)']);
    expect((await tools.get(`/api/products/${old}`)).status).toBe(404);
    await tools.save(oneLine(bread('120'), { store: stores.bakery }));
    await tools.save(oneLine(bread('210'), { store: stores.bakery }));
    const detail = productDetail.parse(await (await tools.get(`/api/products/${current}`)).json());
    expect(detail.purchases).toHaveLength(4);
    expect(Object.keys(await ids(tools))).toEqual(['Pan francés x kg (210)']);
  });

  it('products-E18: unido, la evolución muestra los dos meses con «+10,0 % contra noviembre» y el pan entra en la inflación de diciembre', async () => {
    const { tools, old, current } = await twoBreads();
    const before = inflationSource.parse(
      await (await tools.get('/api/analysis/inflation/2026-12')).json(),
    );
    expect(before.percent).toBeNull();
    await post(tools, { keepId: current, removeId: old });
    const detail = productDetail.parse(await (await tools.get(`/api/products/${current}`)).json());
    expect(detail.months.map((each) => each.month)).toEqual(['2026-11', '2026-12']);
    expect(detail.lastChange).toEqual({ against: '2026-11', percent: expect.closeTo(10, 5) });
    const after = inflationSource.parse(
      await (await tools.get('/api/analysis/inflation/2026-12')).json(),
    );
    expect(after.products.map((each) => each.name)).toEqual(['Pan francés x kg (210)']);
    expect(after.percent).toBeCloseTo(10, 5);
    // La búsqueda encuentra el que queda también por lo del otro.
    const found = productList.parse(await (await tools.get('/api/products?q=120')).json());
    expect(found.products.map((each) => each.id)).toEqual([current]);
  });

  it('products-E10: con código de barras no hay con qué unirlo, y unirlo se rechaza', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(oneLine(milk, { store: stores.coto }));
    const found = await ids(tools);
    const milkId = found['Leche La Serenísima entera ultra 1 L'] as string;
    const steakId = found['Bife de chorizo en trozo'] as string;
    expect(await candidatesOf(tools, milkId)).toEqual([]);
    expect((await post(tools, { keepId: steakId, removeId: milkId })).status).toBe(422);
    expect((await post(tools, { keepId: milkId, removeId: steakId })).status).toBe(422);
  });

  it('products-E11: un producto sin código de barras de Diarco solo se une con otros de Diarco sin código de barras', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(oneLine(bread('120'), { store: stores.bakery }));
    await tools.save(
      oneLine({
        description: 'NALGA X KG',
        code: '17640',
        codeKind: 'internal',
        cleanName: 'Nalga',
      }),
    );
    const found = await ids(tools);
    const steakId = found['Bife de chorizo en trozo'] as string;
    const breadId = found['Pan francés x kg (120)'] as string;
    expect(await candidatesOf(tools, steakId)).toEqual(['Nalga']);
    expect((await post(tools, { keepId: steakId, removeId: breadId })).status).toBe(422);
  });

  it('consigo mismo, 422; uno que no existe, 404; sin ids, 400', async () => {
    const { tools, old } = await twoBreads();
    expect((await post(tools, { keepId: old, removeId: old })).status).toBe(422);
    const missing = '00000000-0000-4000-8000-000000000000';
    expect((await post(tools, { keepId: old, removeId: missing })).status).toBe(404);
    expect((await post(tools, { keepId: old })).status).toBe(400);
    expect((await tools.get(`/api/products/${missing}/merge-candidates`)).status).toBe(404);
    expect((await tools.get('/api/products/x/merge-candidates')).status).toBe(404);
  });
});
