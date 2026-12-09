// Unir dos productos (06 · R3; E09, E10, E11): solo un producto sin código de barras tiene «Unir con
// otro», que lista los del mismo comercio sin código de barras, con su buscador; elegir uno pide
// confirmación y, unidos, vuelve al producto.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { breadDetail, openBread, openMilk } from '../../testing/products.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { mergeKit } from '../../views/standard/products/merge-kit.ts';
import { productKit } from '../../views/standard/products/product-kit.ts';

const merged = (server: Awaited<ReturnType<typeof openBread>>) =>
  server.calls.filter((call) => call.route === 'POST /api/products/merge').map((call) => call.body);

async function openMerge(routes = {}) {
  const server = await openBread(routes);
  await waitFor(() => expect(productKit.canMerge()).toBe(true));
  await productKit.merge();
  return server;
}

describe('unir con otro', () => {
  it('products-E10: la leche, con código de barras, no tiene «Unir con otro»', async () => {
    await openMilk();
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
    expect(productKit.canMerge()).toBe(false);
  });

  it('products-E09, E11: el pan del 210 se une con el del 120 de la misma panadería, con confirmación, y vuelve al producto', async () => {
    const server = await openBread({
      'POST /api/products/merge': [200, { product: breadDetail().product }],
    });
    await waitFor(() => expect(productKit.canMerge()).toBe(true));
    expect(productKit.mergeHint()).toBe(
      'Para cuando Panadería La Espiga le cambió el código o la descripción y quedó como dos productos.',
    );
    await productKit.merge();
    await waitFor(() => expect(mergeKit.rows()).toHaveLength(2));
    expect(location.pathname).toBe('/products/bread210/merge');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Productos');
    expect(mergeKit.intro()).toBe(
      'Elegí el producto de Panadería La Espiga que es el mismo que «Pan francés x kg (210)».',
    );
    expect(mergeKit.placeholder()).toBe('Buscar en Panadería La Espiga');
    await mergeKit.type('pan 12');
    expect(mergeKit.rows()).toEqual(['Pan francés x kg (120)']);
    await mergeKit.choose('Pan francés x kg (120)');
    expect(mergeKit.question()).toBe(
      'Las compras de «Pan francés x kg (120)» pasan a «Pan francés x kg (210)», que queda con su nombre. La evolución del precio se recalcula. No se pueden separar después.',
    );
    await mergeKit.cancel();
    expect(mergeKit.question()).toBeNull();
    expect(merged(server)).toEqual([]);
    await mergeKit.choose('Pan francés x kg (120)');
    await mergeKit.confirm();
    await waitFor(() => expect(location.pathname).toBe('/products/bread210'));
    expect(merged(server)).toEqual([{ keepId: 'bread210', removeId: 'bread120' }]);
  });

  it('sin resultados lo dice; sin ninguno con qué unir, también', async () => {
    await openMerge({ 'GET /api/products/bread210/merge-candidates': [200, { products: [] }] });
    await waitFor(() =>
      expect(mergeKit.message()).toBe(
        'No hay otros productos sin código de barras en Panadería La Espiga',
      ),
    );
    await mergeKit.type('pan');
    expect(mergeKit.message()).toBe('Ningún producto tiene «pan»');
    await mergeKit.clear();
    expect(mergeKit.message()).toMatch(/^No hay otros/);
  });

  it('si no se pudo unir, lo dice y se queda', async () => {
    await openMerge({ 'POST /api/products/merge': [500, { error: 'unexpected' }] });
    await waitFor(() => expect(mergeKit.rows()).toHaveLength(2));
    await mergeKit.choose('Medialunas');
    await mergeKit.confirm();
    await waitFor(() => expect(frameKit.notice()).toBe('No se pudo unir. Revisá la conexión.'));
    expect(location.pathname).toBe('/products/bread210/merge');
  });

  it('sin conexión se ve, pero no se elige', async () => {
    const server = await openMerge();
    await waitFor(() => expect(mergeKit.rows()).toHaveLength(2));
    act(() => server.goOffline());
    await waitFor(() => expect(mergeKit.canChoose()).toBe(false));
  });

  it('un producto que ya no existe lo dice; si no se pudo traer, «Reintentar»', async () => {
    let calls = 0;
    await openMerge({
      'GET /api/products/bread210/merge-candidates': () => {
        calls += 1;
        return calls === 1 ? [500, { error: 'unexpected' }] : [404, { error: 'not-found' }];
      },
    });
    await waitFor(() =>
      expect(mergeKit.message()).toBe('No se pudo traer el producto. Revisá la conexión.'),
    );
    await mergeKit.retry();
    await waitFor(() =>
      expect(mergeKit.message()).toBe(
        'Este producto ya no existe: se unió a otro o se borraron sus compras.',
      ),
    );
  });
});
