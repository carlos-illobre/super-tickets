// Las rutas del análisis, con sesión (diseño de analysis, «API»): Gastos (07 · pantalla 1).
import type { SpendingResponse } from '@supermercado/shared/contracts/analysis';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Purchases } from '../purchases/index.ts';
import { spending } from './spending.ts';

const path = '/api/analysis';

export function addRoutes({ http, sessions, clock }: Platform, purchases: Purchases) {
  http.get(`${path}/spending`, sessions.required, async (c) =>
    c.json((await spending(purchases, localDate(clock.now()))) satisfies SpendingResponse),
  );
}
