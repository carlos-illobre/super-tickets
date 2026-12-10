// Cambiar el nombre del comercio o de una sucursal (05 · R1.3, R2.4; diseño de stores, «2 · Un
// comercio»): la hoja del nombre, del comercio o de una sucursal. Se manda con la versión que se ve; cambiado, aparece «Deshacer» (00 · R3.5).
import { maxNameLength, type StoreDetail } from '@super-tickets/shared/contracts/stores';
import { useState } from 'preact/hooks';
import { type NameSheetModel, sendRename, useNameSheet } from '../app/index.ts';
import { storesApi } from './api.ts';
import { texts } from './texts.ts';

type Target = { kind: 'store' | 'branch'; id: string; name: string; version: number };

const failed = { stale: texts.changedElsewhere, other: texts.renameFailed };
const senderOf = (target: Target, reload: () => void) =>
  target.kind === 'store'
    ? sendRename((body) => storesApi.renameStore(target.id, body), reload, failed)
    : sendRename((body) => storesApi.renameBranch(target.id, body), reload, failed);

export function useStoreNames(shown: StoreDetail | undefined, reload: () => void) {
  const [target, setTarget] = useState<Target | null>(null);
  const names = useNameSheet(maxNameLength, (name) => {
    const chosen = target as Target;
    void senderOf(chosen, reload)({ name, version: chosen.version });
  });
  function open(chosen: Target) {
    setTarget(chosen);
    names.open({
      title: chosen.kind === 'store' ? texts.renameStoreTitle : texts.renameBranchTitle,
      label: chosen.kind === 'store' ? texts.renameStoreLabel : texts.renameBranchLabel,
      value: chosen.name,
    });
  }
  return {
    renameStore: () => open({ kind: 'store', ...(shown as StoreDetail).store }),
    sheet: names.sheet as NameSheetModel | null,
    renameBranch: (branch: Omit<Target, 'kind'>) => open({ kind: 'branch', ...branch }),
  };
}
