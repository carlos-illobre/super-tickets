// GET /api/home (00 · pantalla 1): lo que pinta Inicio en un solo pedido, con sesión. Todavía no hay
// compras, tickets en curso ni la dirección para reenviarlos: llegan con los módulos que los guardan
// (analysis, purchases, settings y receipt-upload), que se suman acá por sus fachadas.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';

export function addHomeRoute({ http, clock, sessions }: Platform): void {
  http.get('/api/home', sessions.required, (c) =>
    c.json({
      today: localDate(clock.now()),
      monthlySpending: null,
      hasPurchases: false,
      receiptsAddress: null,
      pending: { receipts: 0, notices: 0 },
    } satisfies HomeResponse),
  );
}
