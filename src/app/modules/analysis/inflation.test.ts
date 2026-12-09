// De dónde sale la inflación (07 · pantalla 2, R2.5, R2.6, R2.8; E08, E11, E14): se abre tocando una
// inflación en Gastos; los productos por aporte con su precio en los dos meses, el mes anterior y el
// siguiente, y la acumulada con los meses que la forman.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { accumulatedOf, inflationOf, openSpending, sourceOf } from '../../testing/analysis.ts';
import { milkDetail } from '../../testing/products.ts';
import { inflationKit } from '../../views/standard/analysis/inflation-kit.ts';
import { spendingKit } from '../../views/standard/analysis/spending-kit.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { productKit } from '../../views/standard/products/product-kit.ts';

// Ir a una dirección, con el router de la aplicación abierta (cada prueba la abre de nuevo).
type Router = typeof import('../../platform/router.ts');
async function go(to: (paths: Router['paths'], router: Router['router']) => void) {
  const { paths, router } = await import('../../platform/router.ts');
  act(() => to(paths, router));
}

const openDecember = async (routes = {}) => {
  const server = await openSpending({
    'GET /api/analysis/inflation/2026-12': [200, sourceOf()],
    ...routes,
  });
  await waitFor(() => expect(spendingKit.inflation()).toHaveLength(3));
  await spendingKit.press(/^Diciembre en curso/);
  return server;
};

describe('De dónde sale la inflación', () => {
  it('analysis-E08, E15: diciembre sale del cacao y de la leche, primero el que más aportó, con su precio en los dos meses', async () => {
    await openDecember();
    await waitFor(() => expect(inflationKit.card()?.[0]).toBe('+9,1 %'));
    expect(location.pathname).toBe('/spending/inflation/2026-12');
    expect(inflationKit.title()).toBe('Inflación personal');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Gastos');
    expect(inflationKit.month()).toEqual([
      'Diciembre 2026 · en curso',
      'contra noviembre',
      true,
      false,
    ]);
    expect(inflationKit.card()?.[1]).toBe(
      'Calculada con productos que suman el 55 % de lo que compraste. Cada precio es antes de los descuentos.',
    );
    expect(inflationKit.rows()).toEqual([
      ['Cacao en polvo Nesquik 800 g', 'nov. $ 12.000,00 → dic. $ 13.158,75', '+9,7 %', true],
      ['Leche La Serenísima entera ultra 1 L', 'nov. $ 2.400,00 → dic. $ 2.597,87', '+8,2 %', true],
    ]);
    await inflationKit.back();
    await waitFor(() => expect(location.pathname).toBe('/spending'));
  });

  it('cada producto abre su evolución del precio, y Gastos sigue marcado en el menú', async () => {
    await openDecember({ 'GET /api/products/milk': [200, milkDetail()] });
    await waitFor(() => expect(inflationKit.rows()).toHaveLength(2));
    await inflationKit.open(/^Leche La Serenísima/);
    await waitFor(() => expect(productKit.facts()).toHaveLength(3));
    expect(location.pathname).toBe('/products/milk');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Gastos');
  });

  it('analysis-E11: el mes anterior, sin productos para comparar, lo dice; del mes siguiente a la primera compra no se va más atrás', async () => {
    await openDecember({
      'GET /api/analysis/inflation/2026-11': [
        200,
        sourceOf({
          ...inflationOf({
            month: '2026-11',
            isCurrent: false,
            percent: null,
            coveragePercent: null,
          }),
          products: [],
        }),
      ],
      'GET /api/analysis/inflation/2026-09': [
        200,
        sourceOf({ ...inflationOf({ month: '2026-09', isCurrent: false }) }),
      ],
    });
    await waitFor(() => expect(inflationKit.card()).not.toBeNull());
    await inflationKit.previous();
    await waitFor(() =>
      expect(inflationKit.message()).toBe(
        'No hay productos comprados en octubre y en noviembre para comparar',
      ),
    );
    expect(inflationKit.month()).toEqual(['Noviembre 2026', 'contra octubre', true, true]);
    expect(location.pathname).toBe('/spending/inflation/2026-11');
    // Septiembre, el mes siguiente al de la primera compra (agosto).
    await go((paths, router) => router.navigate(paths.inflation('2026-09'), { replace: true }));
    await waitFor(() =>
      expect(inflationKit.month()).toEqual(['Septiembre 2026', 'contra agosto', false, true]),
    );
    await inflationKit.next();
    await waitFor(() => expect(location.pathname).toBe('/spending/inflation/2026-10'));
  });

  it('si no se pudo traer, lo dice y «Reintentar» lo vuelve a pedir', async () => {
    const server = await openDecember({ 'GET /api/analysis/inflation/2026-12': [500, {}] });
    await waitFor(() =>
      expect(inflationKit.message()).toBe('No se pudo traer la inflación. Revisá la conexión.'),
    );
    server.set('GET /api/analysis/inflation/2026-12', [200, sourceOf()]);
    await frameKit.act('Reintentar');
    await waitFor(() => expect(inflationKit.rows()).toHaveLength(2));
  });
});

describe('La inflación en 12 meses', () => {
  it('analysis-E14, E19: la acumulada con cuántos meses tienen número, y sus meses, el más nuevo arriba; tocar uno con número abre sus productos', async () => {
    await openSpending({
      'GET /api/analysis/inflation': [200, accumulatedOf()],
      'GET /api/analysis/inflation/2026-09': [
        200,
        sourceOf({ ...inflationOf({ month: '2026-09', isCurrent: false }) }),
      ],
    });
    await waitFor(() => expect(spendingKit.inflation()).toHaveLength(3));
    await spendingKit.press(/^En 12 meses/);
    await waitFor(() => expect(inflationKit.rows()).toHaveLength(12));
    expect(inflationKit.title()).toBe('Inflación en 12 meses');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Gastos');
    expect(inflationKit.card()).toEqual([
      '+5,1 %',
      'Encadena los meses que tienen número: 2 de 12.',
    ]);
    expect(inflationKit.rows().slice(0, 5)).toEqual([
      ['Diciembre en curso', 'Cobertura: 40 % de lo comprado', '+9,1 %', true],
      ['Noviembre ', 'Sin productos para comparar', '—', false],
      ['Octubre ', 'Sin productos para comparar', '—', false],
      ['Septiembre ', 'Cobertura: 40 % de lo comprado', '−3,7 %', true],
      ['Agosto ', 'Sin mes anterior para comparar', '—', false],
    ]);
    await inflationKit.open(/^Septiembre/);
    await waitFor(() => expect(inflationKit.month()[0]).toBe('Septiembre 2026'));
    expect(location.pathname).toBe('/spending/inflation/2026-09');
  });

  it('sin ningún mes con número, la acumulada no tiene número', async () => {
    await openSpending({
      'GET /api/analysis/inflation': [200, { ...accumulatedOf(), percent: null }],
    });
    await go((paths, router) => router.navigate(paths.accumulated));
    await waitFor(() => expect(inflationKit.card()?.[0]).toBe('—'));
  });
});
