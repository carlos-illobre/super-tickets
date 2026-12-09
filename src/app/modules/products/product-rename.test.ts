// Cambiar el nombre de un producto (06 · R2.1; E07): tocar el nombre abre su hoja, «Listo» lo manda
// con la versión que se ve, el producto se ve como quedó y aparece «Deshacer»; vacío no se manda, el
// mismo nombre tampoco; si otro celular lo cambió, se trae como quedó. Sin conexión no se cambia.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { milkDetail, openMilk } from '../../testing/products.ts';
import type { FakeServer } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { productKit } from '../../views/standard/products/product-kit.ts';

const milkName = 'Leche La Serenísima entera ultra 1 L';
const renamed = (name: string, version: number) =>
  milkDetail({ product: { ...milkDetail().product, name, version } });

const sent = (server: FakeServer) =>
  server.calls.filter((call) => call.route === 'PATCH /api/products/milk').map((call) => call.body);

async function openNamed() {
  let shown = milkDetail();
  const server = await openMilk({
    'GET /api/products/milk': () => [200, shown],
    'PATCH /api/products/milk': (body) => {
      const { name, version } = body as { name: string; version: number };
      const before = shown.product.name;
      shown = renamed(name, version + 1);
      return [200, { product: shown.product, undo: { name: before, version: version + 1 } }];
    },
  });
  await waitFor(() => expect(productKit.facts()).toHaveLength(3));
  return server;
}

describe('cambiar el nombre de un producto', () => {
  it('products-E07: la leche pasa a «Leche entera Serenísima 1 L», aparece «Deshacer» y deshacerlo vuelve el nombre', async () => {
    const server = await openNamed();
    await productKit.rename();
    expect(productKit.sheet()).not.toBeNull();
    await productKit.typeName('Leche entera Serenísima 1 L');
    await productKit.done();
    expect(productKit.sheet()).toBeNull();
    await waitFor(() =>
      expect(productKit.facts()[0]).toEqual(['Nombre', 'Leche entera Serenísima 1 L']),
    );
    expect(frameKit.notice()).toBe('Nombre cambiado');
    expect(sent(server)).toEqual([{ name: 'Leche entera Serenísima 1 L', version: 1 }]);
    await frameKit.undo();
    await waitFor(() => expect(productKit.facts()[0]).toEqual(['Nombre', milkName]));
    expect(sent(server)[1]).toEqual({ name: milkName, version: 2 });
  });

  it('vacío dice «El nombre no puede quedar vacío» y no manda nada; el mismo nombre, tampoco; tocar afuera cierra', async () => {
    const server = await openNamed();
    await productKit.rename();
    await productKit.typeName('   ');
    await productKit.done();
    expect(productKit.sheetError()).toBe('El nombre no puede quedar vacío');
    await productKit.typeName(` ${milkName}`);
    expect(productKit.sheetError()).toBeNull();
    await productKit.done();
    expect(productKit.sheet()).toBeNull();
    await productKit.rename();
    await productKit.closeSheet();
    expect(productKit.sheet()).toBeNull();
    expect(sent(server)).toEqual([]);
  });

  it('si otro celular lo cambió, lo dice y se trae como quedó; si no se pudo, lo dice', async () => {
    let calls = 0;
    await openMilk({
      'GET /api/products/milk': () => [200, calls === 0 ? milkDetail() : renamed('Leche', 2)],
      'PATCH /api/products/milk': () => {
        calls += 1;
        return calls === 1 ? [409, { error: 'stale' }] : [500, { error: 'unexpected' }];
      },
    });
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
    await productKit.rename();
    await productKit.typeName('Leche entera');
    await productKit.done();
    await waitFor(() => expect(productKit.facts()[0]).toEqual(['Nombre', 'Leche']));
    expect(frameKit.notice()).toBe('El producto cambió en otro celular: se ve como quedó.');
    await productKit.rename();
    await productKit.typeName('Leche entera');
    await productKit.done();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo cambiar el nombre. Revisá la conexión.'),
    );
  });

  it('sin conexión se mira, pero el nombre no se toca', async () => {
    const server = await openNamed();
    act(() => server.goOffline());
    await waitFor(() => expect(productKit.canRename()).toBe(false));
    expect(productKit.facts()[0]).toEqual(['Nombre', milkName]);
  });
});
