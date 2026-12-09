// El modelo de un comercio (05 · pantalla 2; diseño de stores, «2 · Un comercio»): se trae al abrirse y
// al volver la conexión; sin ella, lo último visto, que no se cambia. Se cambian el nombre del comercio
// y el de cada sucursal, y se unen dos sucursales.
import { useStore } from '@carlos-illobre/app-kit/store';
import { api } from '../../platform/api.ts';
import { useLoaded } from '../../platform/loaded.ts';
import { router, storeIdOf } from '../../platform/router.ts';
import type { NameSheetModel } from '../app/index.ts';
import { storesApi } from './api.ts';
import { type StoreView, storeView } from './rules.ts';
import { type BranchSheet, useBranchSheet } from './useBranchSheet.ts';
import { useStoreNames } from './useStoreNames.ts';

export type StoreModel = {
  // `gone`: se borraron sus compras.
  state: 'loading' | 'failed' | 'gone' | 'ready';
  view: StoreView | undefined;
  retry(): void;
  // Con conexión se cambian los nombres; sin ella, solo se mira.
  canEdit: boolean;
  rename(): void;
  sheet: NameSheetModel | null;
  openBranch(id: string): void;
  branchSheet: BranchSheet | null;
};

export function useStoreDetail(): StoreModel {
  const id = storeIdOf(useStore(router.route));
  const online = useStore(api.online);
  const { shown, missing, gone, retry } = useLoaded(`store:${id}`, () => storesApi.detail(id));
  const names = useStoreNames(shown, retry);
  const branches = useBranchSheet(shown, retry, names.renameBranch);
  return {
    state: shown ? 'ready' : gone ? 'gone' : missing,
    view: shown && storeView(shown),
    retry,
    canEdit: online,
    rename: names.renameStore,
    sheet: names.sheet,
    openBranch: branches.openBranch,
    branchSheet: branches.branchSheet,
  };
}
