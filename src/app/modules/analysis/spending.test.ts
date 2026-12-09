// Gastos (07 · pantalla 1, R1, R2; E03, E04, E06, E08, E11, E12, E14): lo que va del mes, las barras
// desde la primera compra con el mes en curso marcado, el mes elegido, los meses en lista y la
// inflación personal con su cobertura y la acumulada. El primer mes y sin compras, lo que corresponde.
import { act, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { inflationOf, openSpending, spendingOf } from '../../testing/analysis.ts';
import { openSignedIn } from '../../testing/open.ts';
import { purchaseRowOf, purchasesMonthOf } from '../../testing/purchases.ts';
import { fakeServer } from '../../testing/server.ts';
import { spendingKit } from '../../views/standard/analysis/spending-kit.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';

const monthOf = (month: string) =>
  purchasesMonthOf([purchaseRowOf()], { month, isCurrent: false, firstMonth: '2026-08' });

describe('Gastos', () => {
  it('analysis-E06: arriba, lo que va de diciembre y lo de noviembre a esta altura', async () => {
    await openSpending();
    await waitFor(() =>
      expect(spendingKit.card()).toEqual([
        'Diciembre · en curso',
        '$ 120.000,00',
        'A esta altura del mes pasado llevabas $ 100.000,00 (+20,0 %)',
      ]),
    );
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Gastos');
  });

  it('analysis-E03, E04: desde agosto, diciembre «en curso» y elegido, octubre en $ 0,00; tocar una barra elige su mes', async () => {
    await openSpending();
    await waitFor(() => expect(spendingKit.bars()).toHaveLength(5));
    expect(spendingKit.sections()[0]).toBe('Desde agosto');
    expect(spendingKit.grid()).toEqual(['50 mil', '100 mil', '150 mil']);
    expect(spendingKit.labels()).toEqual(['ago', 'sep', 'oct', 'nov', 'dic']);
    expect(spendingKit.bars()[4]).toEqual(['Diciembre: $ 120.000,00', true, true]);
    expect(spendingKit.selected()).toEqual([
      'Diciembre 2026',
      '$ 120.000,00',
      'En curso · 2 compras · tocá para verlas',
    ]);
    expect(spendingKit.list()).toEqual([
      ['Diciembre · en curso', '$ 120.000,00'],
      ['Noviembre', '$ 100.000,00'],
      ['Octubre', '$ 0,00'],
      ['Septiembre', '$ 115.000,00'],
      ['Agosto', '$ 90.000,00'],
    ]);
    await spendingKit.select(/^Noviembre/);
    expect(spendingKit.selected()).toEqual([
      'Noviembre 2026',
      '$ 100.000,00',
      '3 compras · tocá para verlas',
    ]);
    expect(spendingKit.bars()[3]).toEqual(['Noviembre: $ 100.000,00', false, true]);
  });

  it('analysis-E08, E11, E12, E14: la inflación de diciembre con su cobertura, noviembre sin productos para comparar y la acumulada', async () => {
    await openSpending();
    await waitFor(() => expect(spendingKit.inflation()).toHaveLength(3));
    expect(spendingKit.inflation()).toEqual([
      [
        'Diciembre en curso',
        'Calculada con productos que suman el 55 % de lo que compraste',
        '+9,1 %',
      ],
      ['Noviembre ', 'No hay productos comprados en octubre y en noviembre para comparar', null],
      ['En 12 meses ', 'Acumulada, con 2 de 12 meses', '+5,1 %'],
    ]);
  });

  it('analysis-E07: tocar el mes elegido, o uno de la lista, abre sus compras con «Volver», y Gastos sigue marcado', async () => {
    await openSpending({
      'GET /api/purchases?month=2026-11': [200, monthOf('2026-11')],
      'GET /api/purchases?month=2026-09': [200, monthOf('2026-09')],
    });
    await waitFor(() => expect(spendingKit.bars()).toHaveLength(5));
    await spendingKit.select(/^Noviembre/);
    await spendingKit.openSelected();
    await waitFor(() => expect(frameKit.screen()).toBe('Compras'));
    expect(location.pathname).toBe('/purchases/month/2026-11');
    expect(frameKit.tabs().find((tab) => tab.current)?.name).toBe('Gastos');
    await frameKit.act('Volver');
    await waitFor(() => expect(spendingKit.bars()).toHaveLength(5));
    await spendingKit.openListed(/^Septiembre/);
    await waitFor(() => expect(location.pathname).toBe('/purchases/month/2026-09'));
  });

  it('con 12 meses, «Los últimos 12 meses»; sin acumulada, no se ve', async () => {
    const months = Array.from({ length: 12 }, (_, index) => ({
      month: `2026-${String(index + 1).padStart(2, '0')}`,
      spentCents: 30_000_000,
      purchaseCount: 1,
      isCurrent: index === 11,
    }));
    await openSpending({
      'GET /api/analysis/spending': [
        200,
        spendingOf({
          months,
          firstMonth: '2026-01',
          inflation: [inflationOf({ percent: null, coveragePercent: null })],
          accumulated: { percent: null, monthsWithNumber: 0 },
        }),
      ],
    });
    await waitFor(() => expect(spendingKit.sections()[0]).toBe('Los últimos 12 meses'));
    expect(spendingKit.grid()).toEqual(['200 mil', '400 mil']);
    expect(spendingKit.inflation()).toHaveLength(1);
  });

  it('el primer mes: «Es tu primer mes» y «Hace falta un mes más para comparar»', async () => {
    await openSpending({
      'GET /api/analysis/spending': [
        200,
        spendingOf({
          firstMonth: '2026-12',
          months: [
            { month: '2026-12', spentCents: 300_000_000, purchaseCount: 1, isCurrent: true },
          ],
          soFar: { spentCents: 0, lastMonthSoFarCents: 0, changePercent: null },
          inflation: [],
          accumulated: { percent: null, monthsWithNumber: 0 },
        }),
      ],
    });
    await waitFor(() => expect(spendingKit.sections()[0]).toBe('Tu primer mes'));
    expect(spendingKit.card()?.[2]).toBe('Es tu primer mes: todavía no hay con qué comparar.');
    expect(spendingKit.oneMoreMonth()).toBe('Hace falta un mes más para comparar');
    // Más de 2,6 millones: de a un millón.
    expect(spendingKit.grid()).toEqual(['1000 mil', '2000 mil', '3000 mil']);
  });

  it('sin compras, invita a cargar el primer ticket', async () => {
    await openSpending({
      'GET /api/analysis/spending': [200, spendingOf({ firstMonth: null, months: [] })],
    });
    await waitFor(() =>
      expect(spendingKit.message()).toBe(
        'Cuando cargues tus tickets vas a ver acá cuánto gastás por mes',
      ),
    );
    await spendingKit.press('Cargar ticket');
    await waitFor(() => expect(location.pathname).toBe('/camera'));
  });

  it('si no se pudo traer, lo dice y «Reintentar» lo vuelve a pedir; sin conexión, lo último visto', async () => {
    const server = await openSpending({ 'GET /api/analysis/spending': [500, {}] });
    await waitFor(() =>
      expect(spendingKit.message()).toBe('No se pudo traer los gastos. Revisá la conexión.'),
    );
    server.set('GET /api/analysis/spending', [200, spendingOf()]);
    await spendingKit.press('Reintentar');
    await waitFor(() => expect(spendingKit.bars()).toHaveLength(5));
    await frameKit.go('Inicio');
    act(() => server.goOffline());
    await frameKit.go('Gastos');
    expect(spendingKit.bars()).toHaveLength(5);
  });

  it('sin conexión y sin haberla visto, dice que no se pudo traer', async () => {
    const server = fakeServer();
    await openSignedIn();
    act(() => server.goOffline());
    await frameKit.go('Gastos');
    await waitFor(() =>
      expect(spendingKit.message()).toBe('No se pudo traer los gastos. Revisá la conexión.'),
    );
    // Cuando corren los efectos, sin conexión no se pide.
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(server.asked()).not.toContain('GET /api/analysis/spending');
  });

  it('la que todavía no se bajó, sin conexión, dice que no se puede abrir', async () => {
    vi.doMock('../../views/standard/analysis/Spending.tsx', () => {
      throw new Error('no bajó');
    });
    await openSignedIn();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await frameKit.go('Gastos');
    await waitFor(() =>
      expect(frameKit.screenOffline()).toBe('Sin conexión no se puede abrir esta pantalla.'),
    );
    vi.doUnmock('../../views/standard/analysis/Spending.tsx');
    vi.restoreAllMocks();
  });
});
