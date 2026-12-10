// El detalle de un producto desde el servidor (06 · R5; E14, E16): la evolución del precio de los
// últimos 12 meses, antes de los descuentos, y sus compras, la más nueva arriba, con la cadena de su
// ticket.
import { productDetail, productList } from '@super-tickets/shared/contracts/products';
import { describe, expect, it } from 'vitest';
import { milk, oneLine } from '../../testing/products.ts';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

async function detailOf(tools: Tools, name: string) {
  const { products } = productList.parse(await (await tools.get('/api/products')).json());
  const found = products.find((each) => each.name === name);
  return productDetail.parse(await (await tools.get(`/api/products/${found?.id}`)).json());
}

describe('GET /api/products/:id', () => {
  it('products-E14: la leche a $ 2.400,00 en noviembre y $ 2.597,87 en diciembre cambió +8,2 % contra noviembre', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine(milk, { date: '2026-11-02', unitPriceCents: 240_000 }));
    await tools.save(oneLine(milk, { date: '2026-12-06', unitPriceCents: 259_787 }));
    const detail = await detailOf(tools, 'Leche La Serenísima entera ultra 1 L');
    expect(detail.today).toBe('2026-12-08');
    expect(detail.product).toEqual({
      id: expect.any(String),
      name: 'Leche La Serenísima entera ultra 1 L',
      unit: 'unit',
      code: '7790742348302',
      codeKind: 'barcode',
      storeName: null,
      version: 1,
    });
    expect(detail.months.map((each) => each.month)).toEqual(['2026-11', '2026-12']);
    expect(detail.lastChange).toEqual({ against: '2026-11', percent: expect.closeTo(8.24, 2) });
    expect(detail.yearChangePercent).toBeCloseTo(8.24, 2);
    expect(detail.purchases.map((each) => each.date)).toEqual(['2026-12-06', '2026-11-02']);
    expect(detail.purchases[0]?.store.name).toBe('Diarco Barrio');
  });

  it('products-E16: el cacao con un 15 % de descuento por billetera virtual vale $ 13.158,75, antes del descuento', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    const detail = await detailOf(tools, 'Cacao en polvo Nesquik 800 g');
    expect(detail.months).toEqual([
      { month: '2026-12', priceCents: 1_315_875, changePercent: null },
    ]);
    expect(detail.lastChange).toBeNull();
    expect(detail.yearChangePercent).toBeNull();
    expect(detail.purchases).toEqual([
      expect.objectContaining({
        unitPriceCents: 1_315_875,
        discounts: [expect.objectContaining({ amountCents: 197_381 })],
      }),
    ]);
  });

  it('el código interno de un producto sin código de barras, con su comercio', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    const { product } = await detailOf(tools, 'Bife de chorizo en trozo');
    expect(product).toMatchObject({
      code: '17637',
      codeKind: 'internal-code',
      unit: 'kg',
      storeName: 'Diarco Barrio',
    });
  });

  it('sin ningún código, «Código» sin nada, con su comercio', async () => {
    const tools = await purchasesServer();
    await tools.save(oneLine({ description: 'TOMATE REDONDO', cleanName: 'Tomate redondo' }));
    const { product } = await detailOf(tools, 'Tomate redondo');
    expect(product).toMatchObject({ code: null, codeKind: null, storeName: 'Diarco Barrio' });
  });

  it('las compras de un producto sin ninguna son ninguna', async () => {
    const tools = await purchasesServer();
    expect(await tools.purchases.itemsOfProduct('00000000-0000-4000-8000-000000000000')).toEqual(
      [],
    );
  });

  it('un producto que no existe, o un id que no es un id, no se encuentra', async () => {
    const tools = await purchasesServer();
    for (const id of ['00000000-0000-4000-8000-000000000000', 'nada'])
      expect((await tools.get(`/api/products/${id}`)).status).toBe(404);
  });
});
