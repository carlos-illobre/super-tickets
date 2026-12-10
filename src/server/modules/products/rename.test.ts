// Cambiar el nombre de un producto desde el servidor (06 · R2.1; E07, E08): con la versión que se vio;
// el nombre nuevo se ve en sus compras y lo encuentra la búsqueda, vuelve el cambio inverso para
// «Deshacer», y otra compra del producto no lo cambia.
import { productDetail, productList, renameResult } from '@super-tickets/shared/contracts/products';
import { purchaseDetail } from '@super-tickets/shared/contracts/purchases';
import { describe, expect, it } from 'vitest';
import { bread, milk, oneLine, stores } from '../../testing/products.ts';
import { purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const milkName = 'Leche La Serenísima entera ultra 1 L';

async function idOf(tools: Tools, name: string) {
  const { products } = productList.parse(await (await tools.get('/api/products')).json());
  return products.find((each) => each.name === name)?.id as string;
}

const productNameIn = async (tools: Tools, purchaseId: string) =>
  purchaseDetail.parse(await (await tools.get(`/api/purchases/${purchaseId}`)).json()).items[0]
    ?.productName;

describe('PATCH /api/products/:id', () => {
  it('products-E07: la leche pasa a «Leche entera Serenísima 1 L» en todas sus compras, la búsqueda la encuentra y vuelve el cambio inverso', async () => {
    const tools = await purchasesServer();
    const { purchaseId } = (await tools.save(oneLine(milk))) as { purchaseId: string };
    const id = await idOf(tools, milkName);
    const response = await tools.send('PATCH', `/api/products/${id}`, {
      name: '  Leche entera Serenísima 1 L ',
      version: 1,
    });
    const { product, undo } = renameResult.parse(await response.json());
    expect(product).toMatchObject({
      name: 'Leche entera Serenísima 1 L',
      version: 2,
      storeName: null,
    });
    expect(undo).toEqual({ name: milkName, version: 2 });
    expect(await productNameIn(tools, purchaseId)).toBe('Leche entera Serenísima 1 L');
    const found = productList.parse(
      await (await tools.get('/api/products?q=entera%20seren')).json(),
    );
    expect(found.products.map((each) => each.name)).toEqual(['Leche entera Serenísima 1 L']);
    // «Deshacer» manda el cambio inverso; lo que encontraba antes lo sigue encontrando.
    await tools.send('PATCH', `/api/products/${id}`, undo);
    expect(await productNameIn(tools, purchaseId)).toBe(milkName);
    const again = productList.parse(await (await tools.get('/api/products?q=ultra')).json());
    expect(again.products).toHaveLength(1);
  });

  it('products-E08: con el nombre cambiado, otra compra del producto no lo cambia', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(bread('120'), { store: stores.bakery, date: '2026-11-02' }));
    const id = await idOf(tools, 'Pan francés x kg (120)');
    const response = await tools.send('PATCH', `/api/products/${id}`, {
      name: 'Pan francés',
      version: 1,
    });
    expect(renameResult.parse(await response.json()).product.storeName).toBe('Panadería La Espiga');
    await tools.save(oneLine(bread('120'), { store: stores.bakery }));
    const detail = productDetail.parse(await (await tools.get(`/api/products/${id}`)).json());
    expect(detail.product.name).toBe('Pan francés');
    expect(detail.purchases).toHaveLength(2);
  });

  it('con una versión vieja, 409; sin nombre o con uno de más de 120 letras, 400; uno que no existe, 404', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk));
    const path = `/api/products/${await idOf(tools, milkName)}`;
    expect((await tools.send('PATCH', path, { name: 'Leche', version: 7 })).status).toBe(409);
    expect((await tools.send('PATCH', path, { name: '   ', version: 1 })).status).toBe(400);
    expect((await tools.send('PATCH', path, { name: 'a'.repeat(121), version: 1 })).status).toBe(
      400,
    );
    const missing = '/api/products/00000000-0000-4000-8000-000000000000';
    expect((await tools.send('PATCH', missing, { name: 'Leche', version: 1 })).status).toBe(404);
    expect(
      (await tools.send('PATCH', '/api/products/x', { name: 'Leche', version: 1 })).status,
    ).toBe(404);
  });
});
