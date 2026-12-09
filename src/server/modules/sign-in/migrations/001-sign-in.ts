// Las tablas de entrar (diseño de sign-in): la cuenta única, las sesiones, los celulares con la
// huella y lo que se usa una sola vez (el `nonce` de Google y los desafíos de la huella).
import { type Kysely, sql } from 'kysely';
import type { Migration } from 'kysely/migration';

type Schema = Kysely<unknown>['schema'];

// Una sola fila: el `sub` de Google se guarda en la primera entrada y desde ahí tiene que coincidir.
async function createOwner(db: Kysely<unknown>, schema: Schema) {
  await schema
    .createTable('owner')
    .addColumn('id', 'integer', (col) => col.primaryKey().check(sql`id = 1`))
    .addColumn('google_sub', 'text')
    .addColumn('updated_at', 'timestamptz', (col) => col.notNull())
    .execute();
  await sql`insert into sign_in.owner (id, updated_at) values (1, now())`.execute(db);
}

async function createSessions(schema: Schema) {
  await schema.createType('method').asEnum(['google', 'passkey']).execute();
  await schema
    .createTable('sessions')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('token_hash', 'bytea', (col) => col.notNull().unique())
    .addColumn('device_id', 'text', (col) => col.notNull())
    .addColumn('method', sql`sign_in.method`, (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('last_seen_at', 'timestamptz', (col) => col.notNull())
    .addColumn('closed_at', 'timestamptz')
    .execute();
  await schema
    .createIndex('sessions_open_by_device')
    .on('sessions')
    .column('device_id')
    .where(sql.ref('closed_at'), 'is', null)
    .execute();
}

async function createTrustedDevices(schema: Schema) {
  await schema
    .createTable('trusted_devices')
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('credential_id', 'text', (col) => col.notNull().unique())
    .addColumn('public_key', 'bytea', (col) => col.notNull())
    .addColumn('counter', 'bigint', (col) => col.notNull())
    .addColumn('transports', sql`text[]`, (col) => col.notNull())
    .addColumn('device_id', 'text', (col) => col.notNull())
    .addColumn('device_name', 'text', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) => col.notNull())
    .addColumn('last_used_at', 'timestamptz', (col) => col.notNull())
    .addColumn('removed_at', 'timestamptz')
    .execute();
}

// Lo de un solo uso: con qué propósito se dio, para qué dispositivo (y su nombre, al habilitar la
// huella) y cuándo vence.
async function createNonces(schema: Schema) {
  await schema
    .createType('purpose')
    .asEnum(['google', 'webauthn-register', 'webauthn-sign-in'])
    .execute();
  await schema
    .createTable('nonces')
    .addColumn('value', 'text', (col) => col.primaryKey())
    .addColumn('purpose', sql`sign_in.purpose`, (col) => col.notNull())
    .addColumn('device_id', 'text')
    .addColumn('device_name', 'text')
    .addColumn('expires_at', 'timestamptz', (col) => col.notNull())
    .execute();
}

export const createSignIn: Migration = {
  async up(db: Kysely<unknown>) {
    const schema = db.schema.withSchema('sign_in');
    await createOwner(db, schema);
    await createSessions(schema);
    await createTrustedDevices(schema);
    await createNonces(schema);
  },
};
