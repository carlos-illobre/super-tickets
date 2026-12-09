// El modelo de Comercios (05 · pantalla 1; diseño de stores, «1 · Comercios»): se trae al abrirse y al
// volver la conexión; sin ella, lo último visto. Tocar uno abre su detalle. Sin ninguno, «Cargar
// ticket».
import { useLoaded } from '../../platform/loaded.ts';
import { paths, router } from '../../platform/router.ts';
import { storesApi } from './api.ts';
import { type StoreRowView, storeRows } from './rules.ts';

export type StoresModel = {
  state: 'loading' | 'failed' | 'ready';
  // Vacía: todavía no hay ningún comercio.
  rows: StoreRowView[];
  open(id: string): void;
  canUpload: boolean;
  upload(): void;
  retry(): void;
};

export function useStores(): StoresModel {
  const { shown, missing, online, retry } = useLoaded('stores', storesApi.list);
  return {
    state: shown ? 'ready' : missing,
    rows: shown ? storeRows(shown) : [],
    open: (id) => router.navigate(paths.store(id)),
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    retry,
  };
}
