// La lista de productos y el buscador desde el servidor (06 · R4; E12, E13, E17): del comprado más
// recientemente al más viejo, con su comercio, su último precio y cuántas veces se compró; la búsqueda
// por palabras empezadas, en cualquier orden, sin acentos ni mayúsculas.
import { type ProductList, productList } from '@super-tickets/shared/contracts/products';
import { describe, expect, it } from 'vitest';
import { bread, milk, oneLine, stores } from '../../testing/products.ts';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const list = async (tools: Tools, query?: string) =>
  productList.parse(
    await (
      await tools.get(
        query === undefined ? '/api/products' : `/api/products?q=${encodeURIComponent(query)}`,
      )
    ).json(),
  ).products;

const names = (products: ProductList['products']) => products.map((each) => each.name);

describe('GET /api/products', () => {
  it('products-E17: sin ninguna compra no hay productos', async () => {
    expect(await list(await purchasesServer())).toEqual([]);
  });

  it('products-E13: la leche comprada 3 veces, la última a $ 2.597,87, dice ese precio por unidad y 3 veces', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk, { date: '2026-10-02', unitPriceCents: 230_000 }));
    await tools.save(oneLine(milk, { date: '2026-11-02', unitPriceCents: 240_000 }));
    await tools.save(oneLine(milk, { date: '2026-12-06', unitPriceCents: 259_787 }));
    expect(await list(tools)).toEqual([
      {
        id: expect.any(String),
        name: 'Leche La Serenísima entera ultra 1 L',
        unit: 'unit',
        storeName: 'Diarco Barrio',
        lastUnitPriceCents: 259_787,
        purchaseCount: 3,
        searchText: expect.stringContaining('7790742348302'),
      },
    ]);
  });

  it('R4.2, R4.3: del comprado más recientemente al más viejo; con código de barras en dos comercios, ninguno («varios comercios»)', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk, { date: '2026-11-02' }));
    await tools.save(oneLine(bread('120'), { store: stores.bakery, date: '2026-11-20' }));
    await tools.save(oneLine(milk, { store: stores.coto, date: '2026-10-01' }));
    const products = await list(tools);
    expect(names(products)).toEqual([
      'Pan francés x kg (120)',
      'Leche La Serenísima entera ultra 1 L',
    ]);
    expect(products.map((each) => each.storeName)).toEqual(['Panadería La Espiga', null]);
    expect(products[1]?.purchaseCount).toBe(2);
  });

  it('products-E12: «lech ser» encuentra la leche; las palabras van en cualquier orden y sin acentos, y también el código y la descripción', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    expect(names(await list(tools, 'lech ser'))).toEqual(['Leche La Serenísima entera ultra 1 L']);
    expect(names(await list(tools, 'SERENÍSIMA leche'))).toEqual([
      'Leche La Serenísima entera ultra 1 L',
    ]);
    expect(names(await list(tools, '779074'))).toEqual(['Leche La Serenísima entera ultra 1 L']);
    expect(names(await list(tools, 'trozo'))).toEqual(['Bife de chorizo en trozo']);
    // Empezada: «erenisima» no es el comienzo de ninguna palabra.
    expect(await list(tools, 'erenisima')).toEqual([]);
    expect(await list(tools, 'dulce de leche')).toEqual([]);
    expect(await list(tools, '  ')).toHaveLength(5);
  });

  it('lo buscado de más de 100 letras se rechaza', async () => {
    const tools = await purchasesServer();
    expect((await tools.get(`/api/products?q=${'a'.repeat(101)}`)).status).toBe(422);
  });

  it('se arma con las mismas consultas con un producto o con muchos', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk));
    const count = async (query: string) => {
      const before = tools.server.queries();
      await tools.get(`/api/products${query}`);
      return tools.server.queries() - before;
    };
    const few = [await count(''), await count('?q=leche')];
    await tools.save(diarcoRead());
    expect([await count(''), await count('?q=leche')]).toEqual(few);
  });
});
