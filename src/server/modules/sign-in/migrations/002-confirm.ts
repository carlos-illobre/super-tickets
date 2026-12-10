// El desafío para confirmar un cambio con la huella (01 · R3.5; ADR-018): un propósito más de lo que
// se usa una sola vez.
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

export const addConfirmPurpose: Migration = {
  async up(db: Kysely<unknown>) {
    await sql`alter type sign_in.purpose add value 'webauthn-confirm'`.execute(db);
  },
};
