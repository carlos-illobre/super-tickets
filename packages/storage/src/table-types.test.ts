import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ModuleSchema } from './db.ts';
import { findStaleTableTypes, generateTableTypes, writeTableTypes } from './table-types.ts';

const notes: ModuleSchema = {
  schema: 'notes',
  migrations: {
    '001-notes': {
      up: (db) =>
        db.schema
          .withSchema('notes')
          .createTable('notes')
          .addColumn('id', 'integer', (column) => column.primaryKey())
          .addColumn('status', 'text', (column) => column.notNull())
          .addColumn('photo', 'bytea')
          .execute(),
    },
  },
};
const targets = [{ schema: notes, path: 'src/notes/tables.generated.ts' }];

describe('los tipos de las tablas', () => {
  it('salen de las migraciones, con los valores que el código conoce', async () => {
    const files = await generateTableTypes(targets, { 'notes.notes.status': "'open' | 'closed'" });
    const text = files.get('src/notes/tables.generated.ts') as string;
    expect(text).toMatch(/^\/\/ Las tablas del esquema `notes`/);
    expect(text).toMatch(/status: "open" \| "closed";/);
    expect(text).toMatch(/photo: Uint8Array \| null;/);
    expect(text).not.toMatch(/kysely_migration/);
  });

  it('avisan si faltan o no coinciden; escritos, quedan al día', async () => {
    const root = mkdtempSync(join(tmpdir(), 'table-types-'));
    const stale = [
      'src/notes/tables.generated.ts: no coincide con las migraciones; corré pnpm db:types',
    ];
    expect(await findStaleTableTypes(root, targets)).toEqual(stale);
    await writeTableTypes(root, targets);
    expect(await findStaleTableTypes(root, targets)).toEqual([]);
    const path = join(root, 'src/notes/tables.generated.ts');
    writeFileSync(path, `${readFileSync(path, 'utf8')}// a mano\n`);
    expect(await findStaleTableTypes(root, targets)).toEqual(stale);
  });
});
