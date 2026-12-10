// La auditoría: qué pasó y cuándo, en SQLite, un archivo por año (ADR-012 de Super Tickets, ADR-004
// de Ferrebress). Solo se agregan eventos: no hay forma de cambiarlos ni de borrarlos. Se escriben
// por tandas (una transacción por tanda), así un pedido no espera al disco. Sirve para mirar en la
// máquina si algo raro pasó; no tiene pantalla.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Con este camino, todo queda en la memoria (las pruebas).
export const inMemoryAudit = ':memory:';

export type AuditEvent = { type: string; data?: Record<string, unknown> };
export type StoredEvent = AuditEvent & { at: Date };

export type AuditOptions = {
  // La carpeta de los archivos, o `inMemoryAudit`.
  path: string;
  now: () => Date;
  // La zona horaria con que se cuenta el año de cada evento.
  timeZone: string;
  // Cuánto espera una tanda antes de escribirse, y cuántos eventos la escriben enseguida.
  flushEveryMs?: number;
  batchSize?: number;
};

export type Audit = {
  record(event: AuditEvent): void;
  // Escribe lo que está esperando.
  flush(): void;
  // Todo lo de un año, en orden.
  read(year: number): StoredEvent[];
  close(): void;
};

const table = `create table if not exists events (
  id integer primary key, at integer not null, type text not null, data text not null)`;

// Los archivos de cada año, abiertos (y creados) a medida que hacen falta.
function yearFiles(path: string) {
  const years = new Map<number, DatabaseSync>();
  if (path !== inMemoryAudit) mkdirSync(path, { recursive: true });
  const file = (year: number) => {
    const open = years.get(year);
    if (open) return open;
    const created = new DatabaseSync(path === inMemoryAudit ? path : join(path, `${year}.sqlite`));
    created.exec(table);
    years.set(year, created);
    return created;
  };
  return { years, file };
}

export function createAudit({
  path,
  now,
  timeZone,
  flushEveryMs = 1_000,
  batchSize = 100,
}: AuditOptions): Audit {
  const { years, file } = yearFiles(path);
  const yearOf = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric' });
  let waiting: StoredEvent[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    const batch = waiting;
    waiting = [];
    const byYear = Map.groupBy(batch, (event) => Number(yearOf.format(event.at)));
    for (const [year, events] of byYear) {
      const db = file(year);
      const insert = db.prepare('insert into events (at, type, data) values (?, ?, ?)');
      db.exec('begin');
      for (const { at, type, data } of events)
        insert.run(at.getTime(), type, JSON.stringify(data ?? {}));
      db.exec('commit');
    }
  };

  return {
    record(event) {
      waiting.push({ ...event, at: now() });
      if (waiting.length >= batchSize) flush();
      else timer ??= setTimeout(flush, flushEveryMs);
    },
    flush,
    read(year) {
      flush();
      const rows = file(year).prepare('select at, type, data from events order by id').all() as {
        at: number;
        type: string;
        data: string;
      }[];
      return rows.map(({ at, type, data }) => ({ at: new Date(at), type, data: JSON.parse(data) }));
    },
    close() {
      flush();
      for (const db of years.values()) db.close();
      years.clear();
    },
  };
}
