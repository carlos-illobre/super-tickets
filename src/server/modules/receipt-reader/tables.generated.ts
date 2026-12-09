// Las tablas del esquema `receipt_reader` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export type Int8 = ColumnType<string, bigint | number | string, bigint | number | string>;

export type Json = JsonValue;

export type JsonArray = JsonValue[];

export type JsonObject = {
  [x: string]: JsonValue | undefined;
};

export type JsonPrimitive = boolean | number | string | null;

export type JsonValue = JsonArray | JsonObject | JsonPrimitive;

export type ReceiptReaderEnding = "discarded" | "failed" | "pending-review" | "purchase-deleted" | "saved";

export type ReceiptReaderOutcome = "invalid" | "no-credit" | "no-key" | "not-a-receipt" | "read" | "refused" | "timeout" | "unavailable" | "unreadable";

export type ReceiptReaderReader = "ai" | "ocr";

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface ReceiptReaderReadings {
  cost_usd_micros: Int8;
  duration_ms: number;
  ending: ReceiptReaderEnding;
  for_comparison: Generated<boolean>;
  id: string;
  image_count: number;
  model: string;
  outcome: ReceiptReaderOutcome;
  pending_receipt_id: string | null;
  purchase_id: string | null;
  reader: ReceiptReaderReader;
  result: Json | null;
  started_at: Timestamp;
}

export interface DB {
  "receipt_reader.readings": ReceiptReaderReadings;
}
