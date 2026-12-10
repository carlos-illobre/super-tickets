// El modelo de «Lo que cuesta leer tickets» (08 · R3; pantalla 2): el gasto del mes en curso y el de
// los meses anteriores con «anterior» y «siguiente», y las lecturas del mes, la más nueva arriba
// (02 · R1.5). Se trae al abrirse y al volver la conexión.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { ReadingCostsResponse } from '@super-tickets/shared/contracts/settings';
import {
  localDate,
  type Month,
  monthOf,
  nextMonth,
  previousMonth,
} from '@super-tickets/shared/time';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { paths, router } from '../../platform/router.ts';
import { settingsApi } from './api.ts';
import { type CostRow, costRow, firstMonth, monthTitle, monthTotal } from './rules.ts';
import { texts } from './texts.ts';

type Loading = 'loading' | 'failed' | 'ready';

export type ReadingCostsModel = {
  state: Loading;
  // «Diciembre 2026».
  title: string;
  // «US$ 0,15 · 12 lecturas».
  summary: string;
  rows: CostRow[];
  // Abre la compra de una lectura (R3.3).
  openPurchase(id: string): void;
  canGoBack: boolean;
  canGoForward: boolean;
  previous(): void;
  next(): void;
  retry(): void;
};

export const thisMonth = () => monthOf(localDate(new Date()));

// Lo que cuesta el mes, del servidor.
function useMonthCosts(month: Month) {
  const online = useStore(api.online);
  const [loaded, setLoaded] = useState<ReadingCostsResponse | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    const result = await settingsApi.readingCosts(month);
    if (!result.ok) return setFailed(true);
    setLoaded(result.data);
  }
  useEffect(() => {
    if (online) void load();
  }, [online, month]);
  const state: Loading = failed ? 'failed' : loaded ? 'ready' : 'loading';
  return { loaded, state, retry: () => void load() };
}

export function useReadingCosts(): ReadingCostsModel {
  const current = thisMonth();
  const [month, setMonth] = useState(current);
  const { loaded, state, retry } = useMonthCosts(month);
  // Lo traído es del mes que se ve recién cuando llega.
  const shown = loaded ?? { months: [], readings: [] };
  return {
    state,
    title: monthTitle(month),
    summary: `${monthTotal(shown)} · ${texts.readingCount(shown.readings.length)}`,
    rows: shown.readings.map(costRow),
    openPurchase: (id) => router.navigate(paths.purchase(id)),
    canGoBack: month > firstMonth(shown, current),
    canGoForward: month < current,
    previous: () => setMonth(previousMonth(month)),
    next: () => setMonth(nextMonth(month)),
    retry,
  };
}
