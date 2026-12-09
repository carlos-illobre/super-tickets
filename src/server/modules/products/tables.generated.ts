// Las tablas del esquema `products` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export type ProductsProductKeyKind = "description" | "internal-code";

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface ProductsProductKeys {
  key: string;
  kind: ProductsProductKeyKind;
  product_id: string;
  store_id: string;
}

export interface ProductsProducts {
  barcode: string | null;
  id: string;
  name: string;
  orphaned_at: Timestamp | null;
  search_text: string;
  store_id: string | null;
  unit: string;
  version: Generated<number>;
}

export interface DB {
  "products.product_keys": ProductsProductKeys;
  "products.products": ProductsProducts;
}
