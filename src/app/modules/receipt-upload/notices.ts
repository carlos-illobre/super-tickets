// Los avisos de lo que se guardó solo (03 · R2.3, R2.6) y de los tickets por mail que llegaron con la
// aplicación cerrada (R3.4): llegan con Inicio, con los tickets en curso o por el canal; cada uno se
// muestra una sola vez, en cualquier pantalla, y después se le dice al servidor que ya se vio. Uno
// solo guardado dice qué se guardó, con «Ver»; varios juntos, cuántos de cada uno («Se guardaron 2
// tickets · 1 para revisar»).
import type { Notice } from '@super-tickets/shared/contracts/receipt-upload';
import { localDate } from '@super-tickets/shared/time';
import { notices } from '../../platform/notices.ts';
import { paths, router } from '../../platform/router.ts';
import { appSettings } from '../../platform/settings.ts';
import { uploadApi } from './api.ts';
import { texts } from './texts.ts';

const shown = new Set<string>();

// Cuántos avisos hay de cada clase.
function countsOf(list: readonly Notice[]): Record<Notice['kind'], number> {
  const counts = { saved: 0, 'to-review': 0, duplicate: 0, failed: 0 };
  for (const notice of list) counts[notice.kind] += 1;
  return counts;
}

export function showNotices(list: readonly Notice[]): void {
  const fresh = list.filter((notice) => !shown.has(notice.id));
  if (fresh.length === 0) return;
  for (const notice of fresh) shown.add(notice.id);
  const [only] = fresh;
  if (fresh.length === 1 && only?.kind === 'saved')
    notices.notify(
      texts.saved(only.summary, localDate(new Date())),
      { label: texts.see, run: () => router.navigate(paths.purchase(only.purchaseId)) },
      appSettings.savedNoticeMs,
      { lead: texts.savedLead, mark: only.summary.chain },
    );
  else notices.notify(texts.manyNotices(countsOf(fresh)), undefined, appSettings.savedNoticeMs);
  void uploadApi.seen(fresh.map((notice) => notice.id));
}
