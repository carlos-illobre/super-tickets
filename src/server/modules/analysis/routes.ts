// Las rutas del análisis, con sesión (diseño de analysis, «API»): Gastos (07 · pantalla 1) y de dónde
// sale la inflación (pantalla 2).
import { fail } from '@carlos-illobre/server-kit';
import type {
  AccumulatedSource,
  InflationSource,
  SpendingResponse,
} from '@super-tickets/shared/contracts/analysis';
import { localDate, monthOf } from '@super-tickets/shared/time';
import type { Platform } from '../../platform/modules.ts';
import { accumulatedSource, type InflationDeps, inflationSource } from './inflation.ts';
import { spending } from './spending.ts';

const path = '/api/analysis';

// Un mes que existe y no es posterior al en curso.
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export function addRoutes({ http, sessions, clock }: Platform, deps: InflationDeps) {
  const today = () => localDate(clock.now());
  http.get(`${path}/spending`, sessions.required, async (c) =>
    c.json((await spending(deps.purchases, today())) satisfies SpendingResponse),
  );
  http.get(`${path}/inflation`, sessions.required, async (c) =>
    c.json((await accumulatedSource(deps.purchases, today())) satisfies AccumulatedSource),
  );
  http.get(`${path}/inflation/:month`, sessions.required, async (c) => {
    const month = c.req.param('month');
    if (!monthPattern.test(month) || month > monthOf(today())) return fail(c, 422, 'bad-month');
    return c.json((await inflationSource(deps, today(), month)) satisfies InflationSource);
  });
}
