// Productos (06 · pantalla 1, R4; E12, E13, E17): el destino del menú, la lista del comprado más
// recientemente al más viejo con su comercio, cuántas veces y el último precio, y la búsqueda mientras
// se escribe, con un solo pedido en vuelo. Sin ninguno, «Cargar ticket»; sin conexión, lo último visto.
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { milkRow, openProducts, steakRow } from '../../testing/products.ts';
import type { Reply } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { productsKit } from '../../views/standard/products/products-kit.ts';

describe('Productos', () => {
  it('products-E13: es un destino del menú; la leche dice su comercio, 3 veces y $ 2.597,87 por unidad', async () => {
    await openProducts({
      'GET /api/products': [
        200,
        {
          products: [
            milkRow(),
            steakRow(),
            milkRow({
              id: 'yerba',
              name: 'Yerba',
              storeName: null,
              purchaseCount: 1,
              lastUnitPriceCents: null,
            }),
          ],
        },
      ],
    });
    await waitFor(() => expect(productsKit.rows()).toHaveLength(3));
    expect(frameKit.tabs().map((tab) => tab.name)).toEqual([
      'Inicio',
      'Compras',
      'Gastos',
      'Productos',
      'Más',
    ]);
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Productos');
    expect(productsKit.rows()).toEqual([
      ['Leche La Serenísima entera ultra 1 L', 'Diarco Barrio · 3 veces', '$ 2.597,87', 'por un.'],
      ['Bife de chorizo en trozo', 'Diarco Barrio · 1 vez', '$ 25.499,00', 'por kg'],
      ['Yerba', 'varios comercios · 1 vez', 'sin precio', 'por un.'],
    ]);
  });

  it('products-E12: busca mientras se escribe, una vez por lo escrito; «Borrar» vuelve a la lista', async () => {
    const server = await openProducts({
      'GET /api/products?q=lech%20ser': [200, { products: [milkRow()] }],
    });
    await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
    await productsKit.type('lech ser');
    await waitFor(() => expect(productsKit.rows()).toHaveLength(1));
    expect(productsKit.rows()[0]?.[0]).toBe('Leche La Serenísima entera ultra 1 L');
    expect(server.asked().filter((route) => route.startsWith('GET /api/products?'))).toEqual([
      'GET /api/products?q=lech%20ser',
    ]);
    await productsKit.clear();
    await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
    expect(productsKit.searchBox()?.getAttribute('value') ?? '').toBe('');
  });

  it('lo que se escribe mientras hay un pedido en vuelo se pide cuando vuelve', async () => {
    let answer: (reply: Reply) => void = () => undefined;
    const server = await openProducts({
      'GET /api/products?q=le': () => new Promise<Reply>((resolve) => (answer = resolve)),
      'GET /api/products?q=leche': [200, { products: [milkRow()] }],
    });
    await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
    await productsKit.type('le');
    await waitFor(() => expect(server.asked()).toContain('GET /api/products?q=le'));
    await productsKit.type('che');
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(server.asked()).not.toContain('GET /api/products?q=leche');
    answer([200, { products: [milkRow(), steakRow()] }]);
    await waitFor(() => expect(productsKit.rows()).toHaveLength(1));
    expect(server.asked()).toContain('GET /api/products?q=leche');
  });

  it('sin resultados lo dice', async () => {
    await openProducts({ 'GET /api/products?q=dulce%20de%20leche': [200, { products: [] }] });
    await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
    await productsKit.type('dulce de leche');
    await waitFor(() =>
      expect(productsKit.message()).toBe('Ningún producto tiene «dulce de leche»'),
    );
  });

  it('products-E17: sin ninguna compra dice que aparecen solos, con «Cargar ticket»', async () => {
    await openProducts({ 'GET /api/products': [200, { products: [] }] });
    await waitFor(() =>
      expect(productsKit.message()).toBe('Los productos aparecen solos cuando cargás un ticket'),
    );
    expect(productsKit.searchBox()).toBeNull();
    await productsKit.press('Cargar ticket');
    await waitFor(() => expect(location.pathname).toBe('/camera'));
  });

  it('si no se pudo traer, lo dice y «Reintentar» lo vuelve a pedir', async () => {
    const server = await openProducts({ 'GET /api/products': [500, {}] });
    await waitFor(() =>
      expect(productsKit.message()).toBe('No se pudo traer los productos. Revisá la conexión.'),
    );
    server.set('GET /api/products', [200, { products: [milkRow()] }]);
    await productsKit.press('Reintentar');
    await waitFor(() => expect(productsKit.rows()).toHaveLength(1));
  });

  it('sin conexión, busca en lo último visto', async () => {
    const server = await openProducts();
    await waitFor(() => expect(productsKit.rows()).toHaveLength(2));
    server.goOffline();
    await productsKit.type('bife 176');
    await waitFor(() => expect(productsKit.rows()).toHaveLength(1));
    expect(productsKit.rows()[0]?.[0]).toBe('Bife de chorizo en trozo');
    expect(server.asked().filter((route) => route.includes('?q='))).toEqual([]);
  });

  it('sin conexión y sin nada visto, no se pudo traer', async () => {
    const server = await openProducts({ 'GET /api/products': 'offline' });
    await waitFor(() =>
      expect(productsKit.message()).toBe('No se pudo traer los productos. Revisá la conexión.'),
    );
    server.goOffline();
    await productsKit.type('leche');
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(productsKit.message()).toBe('No se pudo traer los productos. Revisá la conexión.');
  });
});
