// El modelo de «Unir con otro» (06 · R3; pantalla 2): los productos del mismo comercio sin código de
// barras, con su buscador, que busca en lo traído con las mismas palabras empezadas (R4.1). Elegir
// uno pide confirmación, porque no se separan después (R3.4; 00 · R3.6); unidos, vuelve al producto,
// que queda con su nombre y las compras de los dos.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { ProductList } from '@super-tickets/shared/contracts/products';
import { useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { useLoaded } from '../../platform/loaded.ts';
import { notices } from '../../platform/notices.ts';
import { productIdOf, router } from '../../platform/router.ts';
import { productsApi } from './api.ts';
import { type MergeView, mergeView } from './rules.ts';
import { texts } from './texts.ts';

export type MergeModel = {
  state: 'loading' | 'failed' | 'gone' | 'ready';
  // Lo que se ve: qué elegir, los productos, lo que dice si no hay y la confirmación.
  view: MergeView | undefined;
  query: string;
  search(text: string): void;
  clear(): void;
  choose(id: string): void;
  confirm(): void;
  cancel(): void;
  // Sin conexión se ve, pero no se elige.
  canMerge: boolean;
  retry(): void;
};

export function useMerge(): MergeModel {
  const id = productIdOf(useStore(router.route));
  const online = useStore(api.online);
  const product = useLoaded(`product:${id}`, () => productsApi.detail(id));
  const candidates = useLoaded<ProductList>(`merge:${id}`, () => productsApi.candidates(id));
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const kept = product.shown?.product;
  const rows = candidates.shown?.products;

  async function confirm() {
    setChosen(null);
    const result = await productsApi.merge({ keepId: id, removeId: chosen as string });
    if (!result.ok) return notices.notify(texts.mergeFailed);
    history.back();
  }

  const view = kept && rows && mergeView(kept, rows, query, chosen);
  const gone = product.gone || candidates.gone;
  return {
    state: view ? 'ready' : gone ? 'gone' : candidates.missing,
    view,
    query,
    search: setQuery,
    clear: () => setQuery(''),
    choose: setChosen,
    confirm: () => void confirm(),
    cancel: () => setChosen(null),
    canMerge: online,
    retry: () => {
      product.retry();
      candidates.retry();
    },
  };
}
