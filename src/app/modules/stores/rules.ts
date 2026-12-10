// Cómo se ven Comercios y un comercio (05 · pantallas 1 y 2, R1.6, R1.7; maqueta 3), sin tecnología:
// cada comercio con su marca, cuántas compras y la última; uno con su CUIT, sus cadenas si tiene más
// de una, y sus sucursales, con las compras sin sucursal.
import type { Chain } from '@super-tickets/shared/contracts/purchases';
import type { StoreDetail, StoreList } from '@super-tickets/shared/contracts/stores';
import { formatListDate } from '@super-tickets/shared/format';
import { formatTaxId } from '@super-tickets/shared/tax-id';
import { texts } from './texts.ts';

export type StoreRowView = { id: string; name: string; mark: Chain; detail: string };

// «4 compras · última 06/12».
const countAndLast = (count: number, date: string, today: string) =>
  `${texts.purchases(count)} · ${texts.last(formatListDate(date, today))}`;

export const storeRows = (list: StoreList): StoreRowView[] =>
  list.stores.map((store) => ({
    id: store.id,
    name: store.name,
    mark: store.mark,
    detail: countAndLast(store.purchaseCount, store.lastPurchaseDate, list.today),
  }));

export type BranchRowView = { id: string; name: string; detail: string };

export type StoreView = {
  name: string;
  // Su logo o su inicial (R1.6).
  mark: Chain;
  // «Disco · Jumbo», con más de una cadena (R1.7).
  chains: string | null;
  taxId: string;
  branches: BranchRowView[];
  // Sin sucursales, que los tickets no dicen el local.
  noBranches: string | null;
  withoutBranch: string | null;
};

export function storeView(detail: StoreDetail): StoreView {
  const { store } = detail;
  return {
    name: store.name,
    mark: store.mark,
    chains: store.chains.length > 1 ? store.chains.join(' · ') : null,
    taxId: store.taxId === null ? texts.noTaxId : formatTaxId(store.taxId),
    branches: detail.branches.map((branch) => ({
      id: branch.id,
      name: branch.name,
      detail: countAndLast(branch.purchaseCount, branch.lastPurchaseDate, detail.today),
    })),
    noBranches: detail.branches.length === 0 ? texts.noBranches : null,
    withoutBranch:
      detail.withoutBranchCount > 0 ? texts.withoutBranch(detail.withoutBranchCount) : null,
  };
}
