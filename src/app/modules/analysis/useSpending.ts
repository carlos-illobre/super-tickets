// El modelo de Gastos (07 · pantalla 1; diseño de analysis, «1 · Gastos»): se trae al abrirse y al
// volver la conexión; sin ella, se ve lo último visto (00 · R3.2). Tocar una barra elige su mes.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { SpendingResponse } from '@supermercado/shared/contracts/analysis';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { lastSeen } from '../../platform/last-seen.ts';
import { paths, router } from '../../platform/router.ts';
import { analysisApi } from './api.ts';
import { type SelectedView, type SpendingView, selectedView, spendingView } from './spending.ts';

export type SpendingModel = {
  // `none`: todavía no hay ninguna compra.
  state: 'loading' | 'failed' | 'none' | 'ready';
  view: SpendingView | undefined;
  selected: SelectedView | undefined;
  select(month: string): void;
  // «Cargar ticket» anda solo con conexión (00 · R2.1).
  canUpload: boolean;
  upload(): void;
  retry(): void;
};

export function useSpending(): SpendingModel {
  const online = useStore(api.online);
  const [data, setData] = useState<SpendingResponse | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [month, select] = useState<string | null>(null);

  async function load() {
    setFailed(false);
    const result = await analysisApi.spending();
    if (result.ok) return setData(result.data);
    setFailed(true);
  }

  useEffect(() => {
    if (online) void load();
  }, [online]);

  const shown = lastSeen.useLastSeen('spending', data);
  const ready = shown && shown.firstMonth !== null ? shown : undefined;
  const missing = failed || !online ? 'failed' : 'loading';
  return {
    state: shown ? (ready ? 'ready' : 'none') : missing,
    view: ready && spendingView(ready),
    selected: ready && selectedView(ready, month),
    select,
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    retry: () => void load(),
  };
}
