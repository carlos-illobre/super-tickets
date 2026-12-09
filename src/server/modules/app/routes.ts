// GET /api/home (00 · pantalla 1): lo que pinta Inicio en un solo pedido, con sesión: los tickets en
// curso y los avisos sin ver (receipt-upload) y si ya hay compras (purchases). El gasto del mes y la
// dirección para reenviarlos llegan con los módulos que los calculan (analysis, settings), que se
// suman acá por sus fachadas.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Purchases } from '../purchases/index.ts';
import type { ReceiptUpload } from '../receipt-upload/index.ts';

export function addHomeRoute(
  { http, clock, sessions }: Platform,
  upload: ReceiptUpload,
  purchases: Purchases,
): void {
  http.get('/api/home', sessions.required, async (c) => {
    const [pending, hasPurchases] = await Promise.all([upload.pending(), purchases.hasAny()]);
    return c.json({
      today: localDate(clock.now()),
      monthlySpending: null,
      hasPurchases,
      receiptsAddress: null,
      pending,
    } satisfies HomeResponse);
  });
}
