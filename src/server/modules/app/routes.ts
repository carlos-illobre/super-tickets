// GET /api/home (00 · pantalla 1): lo que pinta Inicio en un solo pedido, con sesión: los tickets en
// curso y los avisos sin ver (receipt-upload), si ya hay compras (purchases) y el gasto del mes
// (analysis). La dirección para reenviarlos llega con settings, que se suma acá por su fachada.
import type { HomeResponse } from '@supermercado/shared/contracts/app';
import { localDate } from '@supermercado/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Analysis } from '../analysis/index.ts';
import type { Purchases } from '../purchases/index.ts';
import type { ReceiptUpload } from '../receipt-upload/index.ts';

export type AppDeps = { upload: ReceiptUpload; purchases: Purchases; analysis: Analysis };

export function addHomeRoute(
  { http, clock, sessions }: Platform,
  { upload, purchases, analysis }: AppDeps,
): void {
  http.get('/api/home', sessions.required, async (c) => {
    const today = localDate(clock.now());
    const [pending, hasPurchases, monthlySpending] = await Promise.all([
      upload.pending(),
      purchases.hasAny(),
      analysis.monthlySpending(today),
    ]);
    return c.json({
      today,
      monthlySpending,
      hasPurchases,
      receiptsAddress: null,
      pending,
    } satisfies HomeResponse);
  });
}
