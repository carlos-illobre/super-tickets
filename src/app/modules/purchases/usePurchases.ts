// El modelo de la lista de las compras (04 · pantalla 1; diseño de purchases, «1 · Compras»): arranca
// en el mes en curso o en el de la dirección (el que tocó Gastos, R2.3), y pasa al anterior o al
// siguiente sin dejar el paso en el historial. Se trae al abrirse y al volver la conexión.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { PurchasesMonth } from '@supermercado/shared/contracts/purchases';
import { nextMonth, previousMonth } from '@supermercado/shared/time';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { monthOfPath, paths, router } from '../../platform/router.ts';
import { purchasesApi } from './api.ts';
import { type MonthView, monthView } from './list.ts';

export type PurchasesModel = {
  // `none`: todavía no hay ninguna compra (04 · pantalla 1, «Vacía»).
  state: 'loading' | 'failed' | 'none' | 'ready';
  view: MonthView | undefined;
  // «Cargar ticket» anda solo con conexión (00 · R2.1).
  canUpload: boolean;
  upload(): void;
  previous(): void;
  next(): void;
  open(id: string): void;
  retry(): void;
};

const goToMonth = (month: string) => router.navigate(paths.purchasesOf(month), { replace: true });

export function usePurchases(): PurchasesModel {
  const month = monthOfPath(useStore(router.route));
  const online = useStore(api.online);
  const [data, setData] = useState<PurchasesMonth | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  async function load() {
    setFailed(false);
    const result = await purchasesApi.month(month);
    if (result.ok) return setData(result.data);
    setFailed(true);
  }

  useEffect(() => {
    if (online) void load();
  }, [online, month]);

  const shown = data && (month === null || data.month === month) ? data : undefined;
  return {
    state: shown ? (shown.firstMonth === null ? 'none' : 'ready') : failed ? 'failed' : 'loading',
    view: shown && monthView(shown),
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    previous: () => goToMonth(previousMonth((shown as PurchasesMonth).month)),
    next: () => goToMonth(nextMonth((shown as PurchasesMonth).month)),
    open: (id) => router.navigate(paths.purchase(id)),
    retry: () => void load(),
  };
}
