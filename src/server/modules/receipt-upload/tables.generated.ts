// Las tablas del esquema `receipt_upload` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Generated<T> = T extends ColumnType<infer S, infer I, infer U>
  ? ColumnType<S, I | undefined, U>
  : ColumnType<T, T | undefined, T>;

export type Json = JsonValue;

export type JsonArray = JsonValue[];

export type JsonObject = {
  [x: string]: JsonValue | undefined;
};

export type JsonPrimitive = boolean | number | string | null;

export type JsonValue = JsonArray | JsonObject | JsonPrimitive;

export type ReceiptUploadNoticeKind = "duplicate" | "failed" | "saved" | "to-review";

export type ReceiptUploadPartKind = "image" | "pdf";

export type ReceiptUploadSource = "camera" | "mail";

export type ReceiptUploadState = "duplicate" | "failed" | "reading" | "send-failed" | "sending" | "to-review";

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface ReceiptUploadMailSeen {
  message_id: string;
  received_at: Timestamp;
}

export interface ReceiptUploadNotices {
  created_at: Timestamp;
  id: string;
  kind: ReceiptUploadNoticeKind;
  purchase_id: string | null;
  seen_at: Timestamp | null;
  summary: Json | null;
}

export interface ReceiptUploadPendingReceipts {
  created_at: Timestamp;
  draft: Json | null;
  duplicate_of: string | null;
  failure: Json | null;
  id: string;
  last_part_at: Timestamp;
  mail_text: string | null;
  part_count: number;
  qr: Json | null;
  read_attempts: Generated<number>;
  reading_id: string | null;
  replaces: string | null;
  source: ReceiptUploadSource;
  state: ReceiptUploadState;
  steps_done: Generated<string[]>;
  version: Generated<number>;
}

export interface ReceiptUploadReceiptParts {
  byte_count: number;
  file_hash: string;
  kind: ReceiptUploadPartKind;
  page_count: Generated<number>;
  pending_receipt_id: string;
  position: number;
}

export interface DB {
  "receipt_upload.mail_seen": ReceiptUploadMailSeen;
  "receipt_upload.notices": ReceiptUploadNotices;
  "receipt_upload.pending_receipts": ReceiptUploadPendingReceipts;
  "receipt_upload.receipt_parts": ReceiptUploadReceiptParts;
}
