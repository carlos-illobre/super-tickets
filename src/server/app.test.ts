// El servidor armado: la salud, lo común de todos los pedidos y el apagado (ADR-003, modules/README).
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import { createServer } from './app.ts';
import type { ServerModule } from './platform/modules.ts';
import { testConfig, testServer } from './testing/server.ts';

describe('la salud', () => {
  it('dice la versión que corre, sin sesión ni contrato, y prueba la base', async () => {
    const server = await testServer();
    const before = server.queries();
    const response = await server.http.request('/api/health');
    expect(await response.json()).toEqual({ ok: true, version: 'test' });
    expect(server.queries() - before).toBe(1);
    await server.close();
  });
});

describe('las fotos', () => {
  it('sin dobles de prueba, usa el almacén en disco y el contenedor de las imágenes', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'super-tickets-files-'));
    const server = await createServer({ ...testConfig, FILES_PATH: dir }, []);
    const hash = await server.platform.files.save(new Uint8Array([1, 2]));
    expect(await readdir(dir, { recursive: true })).toContain(`${hash.slice(0, 2)}/${hash}`);
    // El contenedor no está: pedirle algo es que no anda.
    await expect(server.platform.images.normalize(new Uint8Array([1]))).rejects.toThrow(
      'El contenedor de las imágenes no anda',
    );
    await server.close();
    await rm(dir, { recursive: true });
  });
});

describe('los módulos', () => {
  const notes: ServerModule = {
    name: 'notes',
    schema: {
      schema: 'notes',
      migrations: {
        '001': {
          up: (db) =>
            db.schema.withSchema('notes').createTable('notes').addColumn('text', 'text').execute(),
        },
      },
    },
    register({ http, db }) {
      http.get('/api/notes', async (c) =>
        c.json((await sql`select count(*)::int as n from notes.notes`.execute(db)).rows),
      );
      http.post('/api/notes', (c) => c.json({ saved: true }));
    },
  };

  it('migran en su esquema y registran sus rutas, con lo común de todos los pedidos', async () => {
    const server = await testServer([notes, { name: 'plain', register: () => undefined }]);
    expect(await (await server.request('/api/notes')).json()).toEqual([{ n: 0 }]);
    expect((await server.request('/api/notes', { method: 'POST', body: '{}' })).status).toBe(200);
    expect((await server.http.request('/api/notes')).status).toBe(400);
    expect(
      (await server.request('/api/notes', { headers: { 'X-Contract-Version': '0' } })).status,
    ).toBe(426);
    await server.close();
  });
});

describe('la sesión', () => {
  it('sin el módulo de entrar nadie tiene sesión, y se cuenta por dirección', async () => {
    const server = await testServer([
      {
        name: 'inside',
        register: ({ http, sessions }) => {
          http.get('/api/inside', sessions.required, (c) => c.json({}));
        },
      },
    ]);
    expect((await server.request('/api/inside')).status).toBe(401);
    await server.close();
  });
});

describe('el apagado', () => {
  it('espera las tareas en curso antes de cerrar la base y no toma nuevas', async () => {
    const server = await testServer();
    let finish = () => {};
    let finished = false;
    server.platform.tasks.run(() =>
      new Promise<void>((resolve) => (finish = resolve)).then(() => (finished = true)),
    );
    const closing = server.close();
    expect(server.platform.tasks.run(async () => undefined)).toBe(false);
    finish();
    await closing;
    expect(finished).toBe(true);
  });
});
