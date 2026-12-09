// Gastos desde el servidor (07 · pantalla 1, R1, R2; E01–E04, E08, E14, E16): los meses desde la
// primera compra, lo que va del mes, la inflación del mes en curso y del anterior y la acumulada.
import type { SpendingResponse } from '@supermercado/shared/contracts/analysis';
import { describe, expect, it } from 'vitest';
import { diarcoRead, editing, purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

const spending = async (tools: Tools) =>
  (await (await tools.get('/api/analysis/spending')).json()) as SpendingResponse;

// Noviembre: solo el cacao a $ 12.000 y la leche a $ 7.200 por 3.
const novemberRead = () => {
  const read = diarcoRead();
  const [cocoa, , , , milk] = read.lines;
  return {
    ...read,
    date: '2026-11-06',
    receiptNumber: '02809-00100000',
    totalCents: 1_920_000,
    lines: [
      { ...cocoa, amountCents: 1_200_000, unitPriceCents: 1_200_000, discounts: [] },
      { ...milk, amountCents: 720_000, unitPriceCents: 240_000, discounts: [] },
    ],
    footerDiscounts: [],
  } as ReturnType<typeof diarcoRead>;
};

describe('GET /api/analysis/spending', () => {
  it('sin compras no hay meses ni inflación', async () => {
    const tools = await purchasesServer();
    expect(await spending(tools)).toEqual({
      today: '2026-12-08',
      firstMonth: null,
      months: [],
      soFar: { spentCents: 0, lastMonthSoFarCents: 0, changePercent: null },
      inflation: [],
      accumulated: { percent: null, monthsWithNumber: 0 },
    });
  });

  it('analysis-E02, E03: con la primera compra en diciembre, un solo mes y todavía sin inflación', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    const result = await spending(tools);
    expect(result.months).toEqual([
      { month: '2026-12', spentCents: 7_708_215, purchaseCount: 1, isCurrent: true },
    ]);
    expect(result.inflation).toEqual([]);
  });

  it('analysis-E08, E04: la leche y el cacao de noviembre dan +9,1 % en diciembre; los meses sin compras valen cero', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(novemberRead());
    await tools.save({ ...novemberRead(), date: '2026-09-02', receiptNumber: '1-1' });
    const result = await spending(tools);
    expect(result.firstMonth).toBe('2026-09');
    expect(result.months.map((month) => [month.month, month.spentCents])).toEqual([
      ['2026-09', 1_920_000],
      ['2026-10', 0],
      ['2026-11', 1_920_000],
      ['2026-12', 7_708_215],
    ]);
    expect(result.soFar.lastMonthSoFarCents).toBe(1_920_000);
    const [december, november] = result.inflation;
    expect(december).toMatchObject({ month: '2026-12', isCurrent: true, hasPrevious: true });
    expect(december?.percent?.toFixed(1)).toBe('9.1');
    expect(december?.coveragePercent?.toFixed(1)).toBe('23.5');
    // Noviembre no tiene productos de octubre para comparar (R2.5).
    expect(november).toEqual({
      month: '2026-11',
      isCurrent: false,
      hasPrevious: true,
      percent: null,
      coveragePercent: null,
    });
    expect(result.accumulated.monthsWithNumber).toBe(1);
    expect(result.accumulated.percent?.toFixed(1)).toBe('9.1');
  });

  it('analysis-E16: corregir la fecha de una compra la pasa de un mes al otro', async () => {
    const tools = await purchasesServer();
    const { purchaseId } = (await tools.save(diarcoRead())) as { purchaseId: string };
    await tools.save(novemberRead());
    await editing(tools, purchaseId).correct({ kind: 'date', value: '2026-11-07' });
    const result = await spending(tools);
    expect(result.months.map((month) => month.spentCents)).toEqual([9_628_215, 0]);
  });
});
