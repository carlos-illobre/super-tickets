// De dónde sale la inflación desde el servidor (07 · pantalla 2, R2.6, R2.8; E08, E14): los productos
// de un mes por cuánto aportaron, con su nombre, y los meses que forman la acumulada.
import type { AccumulatedSource, InflationSource } from '@super-tickets/shared/contracts/analysis';
import { describe, expect, it } from 'vitest';
import { novemberRead, type Tools } from '../../testing/analysis.ts';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

const source = async (tools: Tools, month: string) =>
  (await (await tools.get(`/api/analysis/inflation/${month}`)).json()) as InflationSource;

describe('GET /api/analysis/inflation/:month', () => {
  it('analysis-E08: diciembre sale de la leche y el cacao, primero el que más aportó, con su precio en los dos meses', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(novemberRead());
    const result = await source(tools, '2026-12');
    expect(result).toMatchObject({
      today: '2026-12-08',
      firstMonth: '2026-11',
      month: '2026-12',
      isCurrent: true,
      hasPrevious: true,
    });
    expect(result.percent?.toFixed(1)).toBe('9.1');
    expect(
      result.products.map((each) => [
        each.name,
        Math.round(each.previousPriceCents),
        Math.round(each.priceCents),
        each.changePercent.toFixed(1),
      ]),
    ).toEqual([
      ['Cacao en polvo Nesquik 800 g', 1_200_000, 1_315_875, '9.7'],
      ['Leche La Serenísima entera ultra 1 L', 240_000, 259_787, '8.2'],
    ]);
  });

  it('el mes de la primera compra no tiene mes anterior ni productos', async () => {
    const tools = await purchasesServer();
    await tools.save(novemberRead());
    expect(await source(tools, '2026-11')).toEqual({
      today: '2026-12-08',
      firstMonth: '2026-11',
      month: '2026-11',
      isCurrent: false,
      hasPrevious: false,
      percent: null,
      coveragePercent: null,
      products: [],
    });
  });

  it.each([
    ['un mes que no existe', '2026-13'],
    ['algo que no es un mes', 'diciembre'],
    ['un mes que todavía no llegó', '2027-01'],
  ])('%s se rechaza', async (_, month) => {
    const tools = await purchasesServer();
    const response = await tools.get(`/api/analysis/inflation/${month}`);
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: 'bad-month' });
  });
});

describe('GET /api/analysis/inflation', () => {
  it('analysis-E14: la acumulada se abre en los 12 meses, cada uno con su inflación y su cobertura', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(novemberRead());
    const result = (await (await tools.get('/api/analysis/inflation')).json()) as AccumulatedSource;
    expect(result.monthsWithNumber).toBe(1);
    expect(result.percent?.toFixed(1)).toBe('9.1');
    expect(result.months).toHaveLength(12);
    expect(result.months[0]).toEqual({
      month: '2026-01',
      isCurrent: false,
      hasPrevious: false,
      percent: null,
      coveragePercent: null,
    });
    expect(result.months.at(-1)).toMatchObject({ month: '2026-12', isCurrent: true });
    expect(result.months.at(-1)?.coveragePercent?.toFixed(1)).toBe('23.5');
  });

  it('sin sesión no se ve', async () => {
    const { server } = await purchasesServer();
    expect((await server.request('/api/analysis/inflation')).status).toBe(401);
    expect((await server.request('/api/analysis/inflation/2026-12')).status).toBe(401);
  });
});
