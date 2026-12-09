import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import { inMemoryUrl, type ModuleSchema, migrate, openDatabase, ping } from './index.ts';

const notes: ModuleSchema = {
  schema: 'notes',
  migrations: {
    '001-notes': {
      up: (db) =>
        db.schema.withSchema('notes').createTable('notes').addColumn('text', 'text').execute(),
    },
  },
};

describe('la base', () => {
  it('migra cada módulo en su esquema, una sola vez, y cuenta las consultas', async () => {
    let queries = 0;
    const db = await openDatabase<unknown>(inMemoryUrl, () => {
      queries += 1;
    });
    await migrate(db, [notes]);
    await migrate(db, [notes]);
    await sql`insert into notes.notes (text) values ('hola')`.execute(db);
    const before = queries;
    const { rows } = await sql<{ text: string }>`select text from notes.notes`.execute(db);
    expect(rows).toEqual([{ text: 'hola' }]);
    expect(queries - before).toBe(1);
    await ping(db);
    await db.destroy();
  });

  it('una migración que falla frena todo', async () => {
    const db = await openDatabase<unknown>(inMemoryUrl);
    const broken: ModuleSchema = {
      schema: 'broken',
      migrations: {
        '001': { up: (trx) => sql`select * from nowhere`.execute(trx).then(() => {}) },
      },
    };
    await expect(migrate(db, [broken])).rejects.toThrow(/nowhere/);
    await db.destroy();
  });

  it('con otra dirección, PostgreSQL de verdad; recién se conecta al consultar', async () => {
    const db = await openDatabase<unknown>('postgres://nadie@127.0.0.1:1/nada');
    await expect(ping(db)).rejects.toThrow();
    await db.destroy();
  });
});
