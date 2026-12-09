// El modelo del detalle de una compra (04 · pantalla 2; diseño de purchases, «2 · El detalle»), por
// ahora solo para mirar: corregir, borrar e ir al producto llegan con sus entregas. Se trae al
// abrirse y al volver la conexión.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import { localDate } from '@supermercado/shared/time';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { purchaseIdOf, router } from '../../platform/router.ts';
import { purchasesApi } from './api.ts';
import { type PurchaseView, purchaseView } from './rules.ts';
import { type ReceiptModel, useReceipt } from './useReceipt.ts';

export type PurchaseModel = {
  state: 'loading' | 'failed' | 'missing' | 'ready';
  view: PurchaseView | undefined;
  retry(): void;
  receipt: ReceiptModel;
};

export function usePurchase(): PurchaseModel {
  const id = purchaseIdOf(useStore(router.route));
  const online = useStore(api.online);
  const [detail, setDetail] = useState<PurchaseDetail | undefined>(undefined);
  const [failure, setFailure] = useState<'failed' | 'missing' | undefined>(undefined);
  const receipt = useReceipt(id, detail?.copyCount ?? 0);

  async function load() {
    setFailure(undefined);
    const result = await purchasesApi.detail(id);
    if (result.ok) return setDetail(result.data);
    setFailure(result.error === 'not-found' ? 'missing' : 'failed');
  }

  useEffect(() => {
    if (online) void load();
  }, [online, id]);

  return {
    state: failure ?? (detail ? 'ready' : 'loading'),
    view: detail && purchaseView(detail, localDate(new Date())),
    retry: () => void load(),
    receipt,
  };
}
