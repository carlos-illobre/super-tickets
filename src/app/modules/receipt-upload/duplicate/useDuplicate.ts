// El modelo de un ticket repetido (03 · pantalla 4, R5.3–R5.5; diseño de receipt-upload, «4 ·
// Repetido»): trae la compra guardada y el ticket nuevo al abrirse y al volver la conexión. La
// elección es la confirmación (00 · R3.6): «Reemplazar» sigue con el nuevo y «Descartar el nuevo» lo
// borra; las dos vuelven a donde estaba. Sin conexión se mira, pero no se elige.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { DuplicateResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { localDate } from '@super-tickets/shared/time';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../../platform/api.ts';
import { notices } from '../../../platform/notices.ts';
import { duplicateIdOf, paths, router } from '../../../platform/router.ts';
import { uploadApi } from '../api.ts';
import { refreshPending } from '../pending.ts';
import { duplicateTexts as texts } from './texts.ts';
import { type DuplicateView, duplicateView } from './view.ts';

type Previous = NonNullable<DuplicateResponse['previous']>;

export type DuplicateModel = {
  state: 'loading' | 'failed' | 'missing' | 'ready';
  view: DuplicateView | undefined;
  canAct: boolean;
  retry(): void;
  seePrevious(): void;
  replace(): void;
  discardNew(): void;
};

// Hecha la elección, vuelve a donde estaba con los tickets en curso al día.
async function choose(done: Promise<{ ok: boolean }>, failed: string) {
  if (!(await done).ok) return notices.notify(failed);
  await refreshPending();
  history.back();
}

export function useDuplicate(): DuplicateModel {
  const id = duplicateIdOf(useStore(router.route));
  const online = useStore(api.online);
  const [loaded, setLoaded] = useState<DuplicateResponse | 'failed' | 'missing' | undefined>();

  async function load() {
    setLoaded(undefined);
    const result = await uploadApi.duplicate(id);
    if (result.ok) return setLoaded(result.data);
    setLoaded(['not-found', 'not-duplicate'].includes(result.error) ? 'missing' : 'failed');
  }

  useEffect(() => {
    if (online) void load();
  }, [online, id]);

  const ready = typeof loaded === 'object' ? loaded : undefined;
  return {
    state: ready ? 'ready' : ((loaded as 'failed' | 'missing' | undefined) ?? 'loading'),
    view: ready && duplicateView(ready, localDate(new Date())),
    canAct: online,
    retry: () => void load(),
    seePrevious: () =>
      router.navigate(
        paths.purchase(((ready as DuplicateResponse).previous as Previous).purchaseId),
      ),
    replace: () => void choose(uploadApi.replace(id), texts.replaceFailed),
    discardNew: () => void choose(uploadApi.discard(id), texts.discardFailed),
  };
}
