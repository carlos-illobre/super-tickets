// Los datos de los servicios (08 · R7; ADR-018): los guardados, sellados en `settings.services` con la
// clave maestra, y los del .env de respaldo. Los abre al arrancar y los tiene en memoria; un valor que
// no abre se deja de lado y queda en la auditoría.
import { createSealer, type Sealer } from '@carlos-illobre/server-kit';
import type { ServiceSource } from '@super-tickets/shared/contracts/services';
import { type Config, masterKeyOf } from '../../../platform/config.ts';
import type { Platform } from '../../../platform/modules.ts';
import type { Db } from '../data.ts';

// Cada dato con su nombre en la base y su variable del .env.
export const fields = {
  apiKey: { name: 'anthropic-api-key', env: 'ANTHROPIC_API_KEY' },
  model: { name: 'receipt-reader-model', env: 'RECEIPT_READER_MODEL' },
  host: { name: 'mailbox-host', env: 'MAILBOX_HOST' },
  user: { name: 'mailbox-user', env: 'MAILBOX_USER' },
  password: { name: 'mailbox-password', env: 'MAILBOX_PASSWORD' },
  receiptsAddress: { name: 'receipts-address', env: 'RECEIPTS_ADDRESS' },
  ownerAddress: { name: 'owner-mail-address', env: 'OWNER_MAIL_ADDRESS' },
} as const satisfies Record<string, { name: string; env: keyof Config }>;

export type Field = keyof typeof fields;
export const aiFields = ['apiKey', 'model'] as const satisfies Field[];
export const mailFields = [
  'host',
  'user',
  'password',
  'receiptsAddress',
  'ownerAddress',
] as const satisfies Field[];

const byName = new Map<string, Field>(
  (Object.keys(fields) as Field[]).map((field) => [fields[field].name, field]),
);
const contextOf = (field: Field) => `services:${fields[field].name}`;

export type ServiceStore = ReturnType<typeof createServiceStore>;
type Stored = Partial<Record<Field, string>>;

// Abre lo guardado; lo que no abre se deja de lado y queda en la auditoría.
async function openStored(platform: Platform, db: Db, sealer: Sealer, stored: Stored) {
  const rows = await db
    .selectFrom('settings.services')
    .select(['name', 'sealed'])
    .where('name', 'in', [...byName.keys()])
    .execute();
  for (const row of rows) {
    const field = byName.get(row.name) as Field;
    try {
      stored[field] = sealer.open(row.sealed, contextOf(field));
    } catch {
      platform.audit.record({ type: 'service-unreadable', data: { name: row.name } });
    }
  }
}

// Sella y guarda los datos nuevos y borra los que se borran, todo junto.
async function writeSealed(db: Db, sealer: Sealer, at: Date, write: Stored, cleared: Field[]) {
  await db.transaction().execute(async (trx) => {
    for (const [field, text] of Object.entries(write) as [Field, string][]) {
      const row = { name: fields[field].name, sealed: sealer.seal(text, contextOf(field)) };
      await trx
        .insertInto('settings.services')
        .values({ ...row, updated_at: at })
        .onConflict((oc) => oc.column('name').doUpdateSet({ ...row, updated_at: at }))
        .execute();
    }
    if (cleared.length > 0)
      await trx
        .deleteFrom('settings.services')
        .where(
          'name',
          'in',
          cleared.map((field) => fields[field].name),
        )
        .execute();
  });
}

export function createServiceStore(platform: Platform, db: Db) {
  const key = masterKeyOf(platform.config);
  const sealer: Sealer | null = key === null ? null : createSealer(key);
  const stored: Stored = {};
  const fromEnv = (field: Field): string | undefined => {
    const value = platform.config[fields[field].env];
    return typeof value === 'string' && value !== '' ? value : undefined;
  };
  return {
    canSave: sealer !== null,
    value: (field: Field) => stored[field] ?? fromEnv(field),
    stored: (field: Field) => stored[field] !== undefined,
    source: (field: Field): ServiceSource =>
      stored[field] !== undefined ? 'app' : fromEnv(field) !== undefined ? 'server' : 'none',
    // Sin clave maestra no hay nada que abrir.
    load: async () => {
      if (sealer !== null) await openStored(platform, db, sealer, stored);
    },
    async write(write: Stored, cleared: Field[]): Promise<void> {
      await writeSealed(db, sealer as Sealer, platform.clock.now(), write, cleared);
      Object.assign(stored, write);
      for (const field of cleared) delete stored[field];
    },
  };
}
