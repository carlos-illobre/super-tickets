// Las rutas de Configuración, con sesión: lo que cuesta leer tickets (08 · pantalla 2: el gasto de
// cada mes con lecturas y las lecturas del mes pedido, la más nueva arriba; R3.1, R3.2) y cambiar
// la tolerancia (R2.1), con su versión y el cambio inverso para «Deshacer».
import { fail, readBody } from '@carlos-illobre/server-kit';
import {
  monthText,
  type ReadingCostsResponse,
  type ToleranceResponse,
  toleranceBody,
} from '@super-tickets/shared/contracts/settings';
import type { Platform } from '../../platform/modules.ts';
import { type Db, readSetting, writeSetting } from './data.ts';
import type { PurchaseSummaries, ReadingCosts } from './ports.ts';

const tolerance = readBody(toleranceBody);

export function addCostsRoute(
  { http, sessions }: Platform,
  costs: ReadingCosts,
  purchases: PurchaseSummaries,
): void {
  http.get('/api/settings/reading-costs', sessions.required, async (c) => {
    const month = monthText.safeParse(c.req.query('month')).data;
    if (month === undefined) return fail(c, 400, 'invalid-month');
    const [months, { readings }] = await Promise.all([
      costs.monthlyTotals(),
      costs.monthCosts(month),
    ]);
    const ids = readings.flatMap((reading) => reading.purchaseId ?? []);
    const summaries = await purchases.summaries(ids);
    return c.json({
      months,
      readings: readings.map((reading) => ({
        ...reading,
        purchase: summaries.get(reading.purchaseId as string) ?? null,
      })),
    } satisfies ReadingCostsResponse);
  });
}

export function addToleranceRoute(
  { http, sessions }: Platform,
  db: Db,
  changed: (cents: number) => void,
): void {
  http.put('/api/settings/tolerance', sessions.required, tolerance.step, async (c) => {
    const { balanceToleranceCents, version } = tolerance.of(c);
    const before = await readSetting(db, 'balance-tolerance-cents');
    const next = await writeSetting(db, 'balance-tolerance-cents', balanceToleranceCents, version);
    if (next === undefined) return fail(c, 409, 'stale');
    changed(balanceToleranceCents);
    return c.json({
      balanceToleranceCents,
      undo: { balanceToleranceCents: before.value as number, version: next },
    } satisfies ToleranceResponse);
  });
}
