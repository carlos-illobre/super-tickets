// Los archivos por contenido: en una carpeta y en la memoria, con la misma forma.
import { mkdtemp, readdir, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diskFiles, type FileStore, memoryFiles } from './files.ts';

const bytes = (text: string) => new TextEncoder().encode(text);

describe.each([
  ['en una carpeta', async () => diskFiles(await mkdtemp(join(tmpdir(), 'files-')))],
  ['en la memoria', async () => memoryFiles()],
])('los archivos %s', (_, open: () => Promise<FileStore>) => {
  it('guarda por contenido, lee y borra', async () => {
    const files = await open();
    const sha256 = await files.save(bytes('foto'));
    expect(sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(await files.save(bytes('foto'))).toBe(sha256);
    expect(new TextDecoder().decode(await files.read(sha256))).toBe('foto');
    expect(await files.list(0)).toEqual([sha256]);
    await files.remove(sha256);
    await files.remove(sha256);
    expect(await files.read(sha256)).toBeUndefined();
    expect(await files.list(0)).toEqual([]);
  });
});

describe('los archivos en una carpeta', () => {
  it('lista solo los que tienen más de la edad pedida, y nada si la carpeta no existe', async () => {
    const root = await mkdtemp(join(tmpdir(), 'files-'));
    const files = diskFiles(root);
    const old = await files.save(bytes('vieja'));
    const fresh = await files.save(bytes('nueva'));
    const hourAgo = new Date(Date.now() - 60 * 60_000);
    await utimes(join(root, old.slice(0, 2), old), hourAgo, hourAgo);
    expect(await files.list(30 * 60_000)).toEqual([old]);
    expect((await files.list(0)).sort()).toEqual([old, fresh].sort());
    expect(await diskFiles(join(root, 'no-existe')).list(0)).toEqual([]);
    // Un temporal que dejó un corte no es un archivo guardado.
    expect((await readdir(join(root, old.slice(0, 2)))).length).toBe(1);
  });

  it('no acepta un nombre que no sea una huella', async () => {
    const files = diskFiles(await mkdtemp(join(tmpdir(), 'files-')));
    await expect(files.read('../../etc/passwd')).rejects.toThrow('no es un SHA-256');
  });
});
