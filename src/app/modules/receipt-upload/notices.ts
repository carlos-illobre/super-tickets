// Los avisos de lo que se guardó solo (03 · R2.3, R2.6): llegan con Inicio, con los tickets en curso
// o por el canal; cada uno se muestra una sola vez, en cualquier pantalla, y después se le dice al
// servidor que ya se vio. Uno solo dice qué se guardó, con «Ver»; varios juntos, cuántos.
import type { Notice } from '@supermercado/shared/contracts/receipt-upload';
import { localDate } from '@supermercado/shared/time';
import { notices } from '../../platform/notices.ts';
import { paths, router } from '../../platform/router.ts';
import { appSettings } from '../../platform/settings.ts';
import { uploadApi } from './api.ts';
import { texts } from './texts.ts';

const shown = new Set<string>();

export function showNotices(list: readonly Notice[]): void {
  const fresh = list.filter((notice) => !shown.has(notice.id));
  if (fresh.length === 0) return;
  for (const notice of fresh) shown.add(notice.id);
  const [only] = fresh;
  if (fresh.length === 1 && only)
    notices.notify(
      texts.saved(only.summary, localDate(new Date())),
      { label: texts.see, run: () => router.navigate(paths.purchase(only.purchaseId)) },
      appSettings.savedNoticeMs,
    );
  else notices.notify(texts.savedMany(fresh.length), undefined, appSettings.savedNoticeMs);
  void uploadApi.seen(fresh.map((notice) => notice.id));
}
