// El modelo del detalle de un producto (06 · pantalla 2; diseño de products, «2 · El detalle»): se trae
// al abrirse y al volver la conexión; sin ella, lo último visto, que no se cambia. Tocar un mes del
// gráfico lo elige (arriba se ve su precio); tocar una compra la abre (R5.4). Tocar el nombre abre la
// hoja para cambiarlo, con la versión que se ve; cambiado, aparece «Deshacer» (R2.1; 00 · R3.5).
import { useStore } from '@carlos-illobre/app-kit/store';
import { maxNameLength, type RenameBody } from '@supermercado/shared/contracts/products';
import { useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { useLoaded } from '../../platform/loaded.ts';
import { notices } from '../../platform/notices.ts';
import { paths, productIdOf, router } from '../../platform/router.ts';
import { type NameSheetModel, notifyRenamed, useNameSheet } from '../app/index.ts';
import { productsApi } from './api.ts';
import {
  type PriceChart,
  type ProductView,
  priceChart,
  productView,
  type Readout,
  readoutOf,
} from './product.ts';
import { texts } from './texts.ts';

export type ProductModel = {
  // `gone`: se unió a otro o se borraron sus compras.
  state: 'loading' | 'failed' | 'gone' | 'ready';
  view: ProductView | undefined;
  // Sin compras en los últimos 12 meses, ni gráfico ni mes elegido.
  chart: { readout: Readout; lines: PriceChart; selected: number } | null;
  select(index: number): void;
  openPurchase(id: string): void;
  retry(): void;
  // Con conexión se cambia; sin ella, solo se mira.
  canEdit: boolean;
  rename(): void;
  sheet: NameSheetModel | null;
};

// Manda el nombre; con «Deshacer», el cambio inverso. Si otro celular lo cambió, se trae como quedó.
function useRename(id: string, reload: () => void) {
  async function send(body: RenameBody) {
    const result = await productsApi.rename(id, body);
    reload();
    if (result.ok) return notifyRenamed(() => void send(result.data.undo));
    notices.notify(result.error === 'stale' ? texts.changedElsewhere : texts.renameFailed);
  }
  return send;
}

export function useProduct(): ProductModel {
  const id = productIdOf(useStore(router.route));
  const online = useStore(api.online);
  const { shown, missing, gone, retry } = useLoaded(`product:${id}`, () => productsApi.detail(id));
  const [selected, setSelected] = useState<number | null>(null);
  const send = useRename(id, retry);
  const names = useNameSheet(maxNameLength, (name) => {
    void send({ name, version: shown?.product.version as number });
  });
  const view = shown && productView(shown);
  const months = shown?.months.length ?? 0;
  const index = selected === null || selected >= months ? months - 1 : selected;
  return {
    state: view ? 'ready' : gone ? 'gone' : missing,
    view,
    chart:
      view && months > 0
        ? { readout: readoutOf(view, index), lines: priceChart(view, index), selected: index }
        : null,
    select: setSelected,
    openPurchase: (purchaseId) => router.navigate(paths.purchase(purchaseId)),
    retry,
    canEdit: online,
    rename: () =>
      names.open({
        title: texts.renameTitle,
        label: texts.renameLabel,
        value: view?.name as string,
      }),
    sheet: names.sheet,
  };
}
