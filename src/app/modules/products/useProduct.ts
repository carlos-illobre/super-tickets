// El modelo del detalle de un producto (06 · pantalla 2; diseño de products, «2 · El detalle»): se trae
// al abrirse y al volver la conexión; sin ella, lo último visto, que no se cambia. Tocar un mes del
// gráfico lo elige (arriba se ve su precio); tocar una compra la abre (R5.4). Tocar el nombre abre la
// hoja para cambiarlo, con la versión que se ve; cambiado, aparece «Deshacer» (R2.1; 00 · R3.5). Solo
// sin código de barras, «Unir con otro» (R3.2; E10).
import { useStore } from '@carlos-illobre/app-kit/store';
import { maxNameLength, type ProductDetail } from '@super-tickets/shared/contracts/products';
import { useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { useLoaded } from '../../platform/loaded.ts';
import { paths, productIdOf, router } from '../../platform/router.ts';
import { type NameSheetModel, sendRename, useNameSheet } from '../app/index.ts';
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
  // Sin código de barras: «Unir con otro», con lo que dice abajo.
  merge: { hint: string; start(): void } | null;
};

// Sin código de barras, «Unir con otro» (R3.2).
const mergeOf = (shown: ProductDetail | undefined, id: string) =>
  shown && shown.product.codeKind !== 'barcode'
    ? {
        hint: texts.mergeHint(shown.product.storeName as string),
        start: () => router.navigate(paths.merge(id)),
      }
    : null;

// El mes elegido del gráfico: el último, si no se eligió otro.
function chartOf(view: ProductView | undefined, selected: number | null) {
  const months = view?.detail.months.length ?? 0;
  if (view === undefined || months === 0) return null;
  const index = selected === null || selected >= months ? months - 1 : selected;
  return { readout: readoutOf(view, index), lines: priceChart(view, index), selected: index };
}

export function useProduct(): ProductModel {
  const id = productIdOf(useStore(router.route));
  const online = useStore(api.online);
  const { shown, missing, gone, retry } = useLoaded(`product:${id}`, () => productsApi.detail(id));
  const [selected, setSelected] = useState<number | null>(null);
  const send = sendRename((body) => productsApi.rename(id, body), retry, {
    stale: texts.changedElsewhere,
    other: texts.renameFailed,
  });
  const names = useNameSheet(maxNameLength, (name) => {
    void send({ name, version: shown?.product.version as number });
  });
  const view = shown && productView(shown);
  return {
    state: view ? 'ready' : gone ? 'gone' : missing,
    view,
    chart: chartOf(view, selected),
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
    merge: mergeOf(shown, id),
  };
}
