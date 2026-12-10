// La hoja de una sucursal (05 · R2.4, R2.5; diseño de stores, «2 · Un comercio»; maqueta 3): tocarla
// la abre con «Cambiar nombre» y, si hay otra, «Unir con otra sucursal». Unir pide la otra de la
// lista de este comercio, cuál nombre queda (el de la tocada, si no se elige otro) y la confirmación
// con la consecuencia, porque no se pueden separar después (00 · R3.6).
import type { BranchRow, StoreDetail } from '@super-tickets/shared/contracts/stores';
import { useState } from 'preact/hooks';
import { notices } from '../../platform/notices.ts';
import { storesApi } from './api.ts';
import { texts } from './texts.ts';

type Close = { title: string; close(): void };

export type BranchSheet = Close &
  (
    | { step: 'menu'; rename(): void; merge: (() => void) | null }
    | { step: 'choose'; question: string; others: BranchRow[]; choose(id: string): void }
    | {
        step: 'confirm';
        names: { name: string; chosen: boolean; choose(): void }[];
        consequence: string;
        confirm(): void;
      }
  );

// En qué paso está: la hoja de la sucursal, elegir la otra o confirmar con el nombre que queda.
type Open = {
  branchId: string;
  choosing: boolean;
  otherId: string | null;
  keepName: string | null;
};

// Manda unir: la tocada queda, con el nombre elegido. Si ya no se puede (otro celular la cambió), se
// trae como quedó.
async function send(branch: BranchRow, other: BranchRow, keepName: string, reload: () => void) {
  const result = await storesApi.mergeBranches({
    keepId: branch.id,
    removeId: other.id,
    keepName,
  });
  reload();
  if (result.ok) return notices.notify(texts.merged(keepName));
  const changed = result.error === 'not-found' || result.error === 'not-mergeable';
  notices.notify(changed ? texts.changedElsewhere : texts.mergeFailed);
}

function confirmStep(branch: BranchRow, other: BranchRow, open: Open, set: (open: Open) => void) {
  const keepName = open.keepName ?? branch.name;
  return {
    step: 'confirm' as const,
    title: texts.mergeTitle,
    names: [branch.name, other.name].map((name) => ({
      name,
      chosen: name === keepName,
      choose: () => set({ ...open, keepName: name }),
    })),
    consequence: texts.mergeConsequence(branch.purchaseCount + other.purchaseCount),
  };
}

export function useBranchSheet(
  shown: StoreDetail | undefined,
  reload: () => void,
  rename: (branch: BranchRow) => void,
) {
  const [open, setOpen] = useState<Open | null>(null);
  const branches = shown?.branches ?? [];
  const branch = branches.find((each) => each.id === open?.branchId);
  const other = branches.find((each) => each.id === open?.otherId);
  const others = branches.filter((each) => each !== branch);
  const close = () => setOpen(null);
  function sheetOf(at: Open, chosen: BranchRow): BranchSheet {
    if (other)
      return {
        ...confirmStep(chosen, other, at, setOpen),
        close,
        confirm() {
          close();
          void send(chosen, other, at.keepName ?? chosen.name, reload);
        },
      };
    if (at.choosing)
      return {
        step: 'choose',
        title: texts.mergeBranch,
        question: texts.mergeQuestion(chosen.name),
        others,
        choose: (otherId) => setOpen({ ...at, choosing: false, otherId }),
        close,
      };
    return {
      step: 'menu',
      title: chosen.name,
      rename() {
        close();
        rename(chosen);
      },
      merge: others.length > 0 ? () => setOpen({ ...at, choosing: true }) : null,
      close,
    };
  }
  return {
    openBranch: (branchId: string) =>
      setOpen({ branchId, choosing: false, otherId: null, keepName: null }),
    branchSheet: open && branch ? sheetOf(open, branch) : null,
  };
}
