// El modelo de un comercio (05 · pantalla 2; diseño de stores, «2 · Un comercio»): se trae al abrirse y
// al volver la conexión; sin ella, lo último visto.
import { useStore } from '@carlos-illobre/app-kit/store';
import { useLoaded } from '../../platform/loaded.ts';
import { router, storeIdOf } from '../../platform/router.ts';
import { storesApi } from './api.ts';
import { type StoreView, storeView } from './rules.ts';

export type StoreModel = {
  // `gone`: se borraron sus compras.
  state: 'loading' | 'failed' | 'gone' | 'ready';
  view: StoreView | undefined;
  retry(): void;
};

export function useStoreDetail(): StoreModel {
  const id = storeIdOf(useStore(router.route));
  const { shown, missing, gone, retry } = useLoaded(`store:${id}`, () => storesApi.detail(id));
  return {
    state: shown ? 'ready' : gone ? 'gone' : missing,
    view: shown && storeView(shown),
    retry,
  };
}
