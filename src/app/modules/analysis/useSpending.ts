// El modelo de Gastos (07 · pantalla 1; diseño de analysis, «1 · Gastos»): se trae al abrirse y al
// volver la conexión; sin ella, se ve lo último visto (00 · R3.2). Tocar una barra elige su mes; un
// mes abre sus compras (R1.4) y una inflación, de dónde sale (pantalla 2).
import { useState } from 'preact/hooks';
import { useLoaded } from '../../platform/loaded.ts';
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
  // Un mes abre su lista de compras (R1.4).
  openMonth(month: string): void;
  openInflation(month: string): void;
  openAccumulated(): void;
  retry(): void;
};

export function useSpending(): SpendingModel {
  const { shown, missing, online, retry } = useLoaded('spending', analysisApi.spending);
  const [month, select] = useState<string | null>(null);
  const ready = shown && shown.firstMonth !== null ? shown : undefined;
  return {
    state: shown ? (ready ? 'ready' : 'none') : missing,
    view: ready && spendingView(ready),
    selected: ready && selectedView(ready, month),
    select,
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    openMonth: (spent) => router.navigate(paths.purchasesOf(spent)),
    openInflation: (inflation) => router.navigate(paths.inflation(inflation)),
    openAccumulated: () => router.navigate(paths.accumulated),
    retry,
  };
}
