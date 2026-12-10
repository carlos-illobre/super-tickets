// El detalle de un producto (06 · pantalla 2, R5; E14, E16): se abre tocándolo en Productos; sus datos,
// la evolución del precio con el mes elegido arriba y cuánto cambió, la tabla de cada mes y sus
// compras, que se abren. Un producto que ya no existe lo dice; sin conexión, lo último visto.

import type { ProductPurchase } from '@super-tickets/shared/contracts/products';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { milkDetail, openMilk } from '../../testing/products.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { productKit } from '../../views/standard/products/product-kit.ts';

describe('El detalle de un producto', () => {
  // E16 (el precio antes del descuento) lo cuenta el servidor; acá, el precio con su descuento abajo.
  it('products-E14: la leche a $ 2.400,00 en noviembre y $ 2.597,87 en diciembre dice «+8,2 % contra noviembre»', async () => {
    await openMilk();
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
    expect(location.pathname).toBe('/products/milk');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Productos');
    expect(productKit.facts()).toEqual([
      ['Nombre', 'Leche La Serenísima entera ultra 1 L'],
      ['Unidad', 'un.'],
      ['Código de barras', '7790742348302'],
    ]);
    expect(productKit.readout()).toEqual([
      'Diciembre 2026 · por un.',
      '$ 2.597,87',
      '+8,2 %contra noviembre',
    ]);
    expect(productKit.chosenMonth()).toBe('D');
    expect(productKit.delta()).toBe('+8,2 % contra noviembre · +8,2 % en 12 meses');
    expect(productKit.months()).toEqual(['Diciembre$ 2.597,87 +8,2 %', 'Noviembre$ 2.400,00 ']);
    expect(productKit.purchases()).toEqual([
      [
        'Diarco Barrio',
        '06/12 · 3 un.',
        '15% Billeteras Virtuales −$ 1.169,04',
        '$ 2.597,87',
        'por un.',
      ],
      ['Diarco Barrio', '02/11 · sin leer', 'Descuento −$ 10,00', 'sin leer', 'por un.'],
    ]);
  });

  it('R5.3: tocar noviembre en el gráfico lo muestra arriba, el primer mes con compras', async () => {
    await openMilk();
    await waitFor(() => expect(productKit.hasChart()).toBe(true));
    await productKit.choose('Noviembre 2026: $ 2.400,00');
    expect(productKit.readout()).toEqual([
      'Noviembre 2026 · por un.',
      '$ 2.400,00',
      'primer mescon compras',
    ]);
    expect(productKit.chosenMonth()).toBe('N');
  });

  it('el bife sin código de barras dice su comercio y su código interno; comprado en un solo mes, no hay con qué comparar', async () => {
    await openMilk({
      'GET /api/products/milk': [
        200,
        milkDetail({
          product: {
            id: 'milk',
            name: 'Bife de chorizo en trozo',
            unit: 'kg',
            code: '17637',
            codeKind: 'internal-code',
            storeName: 'Diarco Barrio',
            version: 1,
          },
          months: [{ month: '2026-12', priceCents: 2_549_900, changePercent: null }],
          lastChange: null,
          yearChangePercent: null,
          purchases: [
            {
              ...(milkDetail().purchases[0] as ProductPurchase),
              quantityMilli: 1095,
              unitPriceCents: 2_549_900,
              discounts: [],
            },
          ],
        }),
      ],
    });
    await waitFor(() => expect(productKit.facts()).toHaveLength(4));
    expect(productKit.facts().slice(1)).toEqual([
      ['Unidad', 'kg'],
      ['Código interno', '17637'],
      ['Comercio', 'Diarco Barrio'],
    ]);
    expect(productKit.delta()).toBe('Se compró en un solo mes: todavía no hay con qué comparar.');
    expect(productKit.purchases()).toEqual([
      ['Diarco Barrio', '06/12 · 1,095 kg', '$ 25.499,00', 'por kg'],
    ]);
  });

  it('sin compras en los últimos 12 meses y sin código, no hay gráfico y dice «sin código»', async () => {
    await openMilk({
      'GET /api/products/milk': [
        200,
        milkDetail({
          product: { ...milkDetail().product, code: null, codeKind: null, storeName: 'Coto' },
          months: [],
          lastChange: null,
          yearChangePercent: null,
          purchases: [],
        }),
      ],
    });
    await waitFor(() => expect(productKit.facts()).toHaveLength(4));
    expect(productKit.facts()[2]).toEqual(['Código', 'sin código']);
    expect(productKit.hasChart()).toBe(false);
  });

  it('R5.4: tocar una compra la abre', async () => {
    await openMilk();
    await waitFor(() => expect(productKit.purchases()).toHaveLength(2));
    await productKit.openPurchase(1);
    await waitFor(() => expect(location.pathname).toBe('/purchases/november'));
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Productos');
  });

  it('un producto que ya no existe lo dice', async () => {
    await openMilk({ 'GET /api/products/milk': [404, { error: 'not-found' }] });
    await waitFor(() =>
      expect(productKit.message()).toBe(
        'Este producto ya no existe: se unió a otro o se borraron sus compras.',
      ),
    );
  });

  it('si no se pudo traer, «Reintentar» lo trae', async () => {
    let calls = 0;
    await openMilk({
      'GET /api/products/milk': () => {
        calls += 1;
        return calls === 1 ? [500, { error: 'unexpected' }] : [200, milkDetail()];
      },
    });
    await waitFor(() =>
      expect(productKit.message()).toBe('No se pudo traer el producto. Revisá la conexión.'),
    );
    await productKit.retry();
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
  });
});
