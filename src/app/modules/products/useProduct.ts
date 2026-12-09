// El modelo del detalle de un producto (06 · pantalla 2; diseño de products, «2 · El detalle»): se trae
// al abrirse y al volver la conexión; sin ella, lo último visto. Tocar un mes del gráfico lo elige
// (arriba se ve su precio); tocar una compra la abre (R5.4).
import { useStore } from '@carlos-illobre/app-kit/store';
import { useState } from 'preact/hooks';
import { useLoaded } from '../../platform/loaded.ts';
import { paths, productIdOf, router } from '../../platform/router.ts';
import { productsApi } from './api.ts';
import {
  type PriceChart,
  type ProductView,
  priceChart,
  productView,
  type Readout,
  readoutOf,
} from './product.ts';

export type ProductModel = {
  // `gone`: se unió a otro o se borraron sus compras.
  state: 'loading' | 'failed' | 'gone' | 'ready';
  view: ProductView | undefined;
  // Sin compras en los últimos 12 meses, ni gráfico ni mes elegido.
  chart: { readout: Readout; lines: PriceChart; selected: number } | null;
  select(index: number): void;
  openPurchase(id: string): void;
  retry(): void;
};

export function useProduct(): ProductModel {
  const id = productIdOf(useStore(router.route));
  const { shown, missing, gone, retry } = useLoaded(`product:${id}`, () => productsApi.detail(id));
  const [selected, setSelected] = useState<number | null>(null);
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
  };
}
