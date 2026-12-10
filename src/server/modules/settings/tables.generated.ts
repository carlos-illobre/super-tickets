// Las tablas del esquema `settings` como las dejan sus migraciones. Lo genera `pnpm db:types`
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

export type Timestamp = ColumnType<Date, Date | string, Date | string>;

export interface SettingsServices {
  name: string;
  sealed: Uint8Array;
  updated_at: Timestamp;
}

export interface SettingsSettings {
  key: string;
  value: Json;
  version: Generated<number>;
}

export interface DB {
  "settings.services": SettingsServices;
  "settings.settings": SettingsSettings;
}
