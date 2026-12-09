// GET /api/home (00 · pantalla 1): lo que pinta Inicio en un solo pedido, con sesión: los tickets en
// curso (receipt-upload). Todavía no hay compras ni la dirección para reenviarlos: llegan con los
// módulos que los guardan (analysis, purchases, settings), que se suman acá por sus fachadas.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { ReceiptUpload } from '../receipt-upload/index.ts';

export function addHomeRoute({ http, clock, sessions }: Platform, upload: ReceiptUpload): void {
  http.get('/api/home', sessions.required, async (c) =>
    c.json({
      today: localDate(clock.now()),
      monthlySpending: null,
      hasPurchases: false,
      receiptsAddress: null,
      pending: { receipts: await upload.pending(), notices: 0 },
    } satisfies HomeResponse),
  );
}
