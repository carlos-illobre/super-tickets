// GET /api/settings/reading-costs?month=YYYY-MM (08 · pantalla 2), con sesión: el gasto de cada mes
// con lecturas y las lecturas del mes pedido, la más nueva arriba (R3.1, R3.2).
import { fail } from '@carlos-illobre/server-kit';
import { monthText, type ReadingCostsResponse } from '@supermercado/shared/contracts/settings';
import type { Platform } from '../../platform/modules.ts';
import type { ReadingCosts } from './ports.ts';

export function addCostsRoute({ http, sessions }: Platform, costs: ReadingCosts): void {
  http.get('/api/settings/reading-costs', sessions.required, async (c) => {
    const month = monthText.safeParse(c.req.query('month')).data;
    if (month === undefined) return fail(c, 400, 'invalid-month');
    const [months, { readings }] = await Promise.all([
      costs.monthlyTotals(),
      costs.monthCosts(month),
    ]);
    return c.json({ months, readings } satisfies ReadingCostsResponse);
  });
}
