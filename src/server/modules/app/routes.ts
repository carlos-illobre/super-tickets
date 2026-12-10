// GET /api/home (00 · pantalla 1): lo que pinta Inicio en un solo pedido, con sesión: los tickets en
// curso y los avisos sin ver (receipt-upload), si ya hay compras (purchases) y el gasto del mes
// (analysis), y la dirección para reenviarlos por mail (settings), que Inicio muestra la primera vez.
import type { HomeResponse } from '@super-tickets/shared/contracts/app';
import { localDate } from '@super-tickets/shared/time';
import type { Platform } from '../../platform/modules.ts';
import type { Analysis } from '../analysis/index.ts';
import type { Purchases } from '../purchases/index.ts';
import type { ReceiptUpload } from '../receipt-upload/index.ts';
import type { Settings } from '../settings/index.ts';

export type AppDeps = {
  upload: ReceiptUpload;
  purchases: Purchases;
  analysis: Analysis;
  settings: Settings;
};

export function addHomeRoute(
  { http, clock, sessions }: Platform,
  { upload, purchases, analysis, settings }: AppDeps,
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
      receiptsAddress: settings.receiptsAddress(),
      pending,
    } satisfies HomeResponse);
  });
}
