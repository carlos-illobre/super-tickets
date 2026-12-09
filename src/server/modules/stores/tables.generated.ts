// Las tablas del esquema `stores` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export type StoresBranchKeyKind = "address" | "number";

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface StoresBranches {
  id: string;
  name: string;
  orphaned_at: Timestamp | null;
  store_id: string;
  version: Generated<number>;
}

export interface StoresBranchKeys {
  branch_id: string;
  key: string;
  kind: StoresBranchKeyKind;
  store_id: string;
}

export interface StoresStores {
  id: string;
  name: string;
  name_key: string;
  orphaned_at: Timestamp | null;
  read_name: string;
  tax_id: string | null;
  version: Generated<number>;
}

export interface DB {
  "stores.branch_keys": StoresBranchKeys;
  "stores.branches": StoresBranches;
  "stores.stores": StoresStores;
}
