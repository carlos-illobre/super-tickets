// Las tablas del esquema `sign_in` como las dejan sus migraciones. Lo genera `pnpm db:types`
// y `pnpm check` controla que esté al día: no se edita a mano.
import type { ColumnType } from "kysely";

export type Int8 = ColumnType<string, bigint | number | string, bigint | number | string>;

export type SignInMethod = "google" | "passkey";

export type SignInPurpose = "google" | "webauthn-confirm" | "webauthn-register" | "webauthn-sign-in";

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface SignInNonces {
  device_id: string | null;
  device_name: string | null;
  expires_at: Timestamp;
  purpose: SignInPurpose;
  value: string;
}

export interface SignInOwner {
  google_sub: string | null;
  id: number;
  updated_at: Timestamp;
}

export interface SignInSessions {
  closed_at: Timestamp | null;
  created_at: Timestamp;
  device_id: string;
  id: string;
  last_seen_at: Timestamp;
  method: SignInMethod;
  token_hash: Uint8Array;
}

export interface SignInTrustedDevices {
  counter: Int8;
  created_at: Timestamp;
  credential_id: string;
  device_id: string;
  device_name: string;
  id: string;
  last_used_at: Timestamp;
  public_key: Uint8Array;
  removed_at: Timestamp | null;
  transports: string[];
}

export interface DB {
  "sign_in.nonces": SignInNonces;
  "sign_in.owner": SignInOwner;
  "sign_in.sessions": SignInSessions;
  "sign_in.trusted_devices": SignInTrustedDevices;
}
