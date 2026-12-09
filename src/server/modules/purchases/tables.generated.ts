// Las tablas del esquema `purchases` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export type Int8 = ColumnType<string, bigint | number | string, bigint | number | string>;

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface PurchasesItemDiscounts {
  amount_cents: number;
  item_id: string;
  name: string | null;
  position: number;
}

export interface PurchasesItems {
  amount_cents: number;
  code: string | null;
  code_kind: string | null;
  description: string | null;
  id: string;
  merged_line_count: Generated<number>;
  position: number;
  product_id: string;
  purchase_id: string;
  quantity_milli: number | null;
  unit: string;
  unit_price_cents: number | null;
}

export interface PurchasesPurchaseDiscounts {
  amount_cents: number;
  name: string | null;
  position: number;
  purchase_id: string;
}

export interface PurchasesPurchases {
  branch_id: string | null;
  created_at: Timestamp;
  date: Timestamp;
  discounts_total_cents: Int8;
  id: string;
  lines_total_cents: Int8;
  receipt_number: string | null;
  store_id: string;
  time: string | null;
  total_cents: number;
  trade_name: string | null;
  unit_count: number | null;
  version: Generated<number>;
}

export interface PurchasesReceiptCopies {
  bytes: Uint8Array | null;
  kind: string;
  position: number;
  purchase_id: string;
  text: string | null;
}

export interface DB {
  "purchases.item_discounts": PurchasesItemDiscounts;
  "purchases.items": PurchasesItems;
  "purchases.purchase_discounts": PurchasesPurchaseDiscounts;
  "purchases.purchases": PurchasesPurchases;
  "purchases.receipt_copies": PurchasesReceiptCopies;
}
