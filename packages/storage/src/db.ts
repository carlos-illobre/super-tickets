// La base de datos (ADR-004 de Super Tickets, ADR-009 de Ferrebress): abre PostgreSQL, o PGlite
// dentro del proceso en las pruebas, y corre las migraciones de cada módulo en su propio esquema.
import { Kysely, PostgresDialect, sql } from 'kysely';
import { type Migration, Migrator } from 'kysely/migration';
import pg from 'pg';

// Cada módulo lleva su propia tabla de migraciones en su esquema, y migra en el orden en que se
// registra.
export type ModuleSchema = { schema: string; migrations: Record<string, Migration> };

// La dirección que elige PGlite en lugar de PostgreSQL (ADR-006).
export const inMemoryUrl = 'memory://';

// Una base ya creada desde donde arranca cada PGlite: crearla de cero tarda unos segundos, y las
// pruebas abren una por archivo (testing/).
let memoryTemplate: Blob | undefined;
export const useMemoryTemplate = (template: Blob | undefined): void => {
  memoryTemplate = template;
};

// PostgreSQL de verdad; con `memory://`, PGlite. PGlite es una dependencia de desarrollo: se carga
// recién si se pide, así no va en la imagen del servidor. Trae `pg_trgm` (los índices de trigramas para
// buscar por partes de palabras), que en PostgreSQL viene con la imagen oficial: así una migración
// puede crearla igual en los dos. `onQuery` se entera de cada consulta: así
// las pruebas cuentan cuántas hace cada pedido (ADR-006).
export async function openDatabase<T>(url: string, onQuery?: () => void): Promise<Kysely<T>> {
  const log = onQuery && { log: () => onQuery() };
  if (url !== inMemoryUrl) {
    return new Kysely<T>({
      dialect: new PostgresDialect({ pool: new pg.Pool({ connectionString: url }) }),
      ...log,
    });
  }
  const [{ PGlite }, { PGliteDialect }, { pg_trgm }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('kysely-pglite-dialect'),
    import('@electric-sql/pglite/contrib/pg_trgm'),
  ]);
  const pglite = new PGlite({
    extensions: { pg_trgm },
    ...(memoryTemplate && { loadDataDir: memoryTemplate }),
  });
  return new Kysely<T>({ dialect: new PGliteDialect(pglite), ...log });
}

export async function migrate(
  db: Kysely<unknown>,
  modules: readonly ModuleSchema[],
): Promise<void> {
  for (const { schema, migrations } of modules) {
    await sql`create schema if not exists ${sql.id(schema)}`.execute(db);
    const migrator = new Migrator({
      db,
      provider: { getMigrations: async () => migrations },
      migrationTableSchema: schema,
    });
    const { error } = await migrator.migrateToLatest();
    if (error) throw error;
  }
}

// Que la base contesta: lo usa la salud del servidor.
export async function ping(db: Kysely<unknown>): Promise<void> {
  await sql`select 1`.execute(db);
}
