// Los archivos guardados una vez por contenido (su SHA-256): guardar dos veces el mismo no lo
// guarda dos veces. En la máquina, una carpeta (un volumen); en las pruebas, la memoria. Quien los
// usa no sabe dónde están. Se escriben en un temporal y se mueven a su lugar: un corte no deja un
// archivo a medias con el nombre de uno entero.
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export type FileStore = {
  // Guarda el contenido y devuelve su huella.
  save(data: Uint8Array): Promise<string>;
  read(sha256: string): Promise<Uint8Array | undefined>;
  remove(sha256: string): Promise<void>;
  // Los guardados desde hace más de `minAgeMs`, para borrar los que no son de nadie: uno más nuevo
  // puede ser de un pedido que todavía no anotó su huella.
  list(minAgeMs: number): Promise<string[]>;
};

const sha256Of = (data: Uint8Array) => createHash('sha256').update(data).digest('hex');
const hexOnly = /^[0-9a-f]{64}$/;
const checked = (sha256: string) => {
  if (!hexOnly.test(sha256)) throw new Error('no es un SHA-256');
  return sha256;
};

export function diskFiles(root: string): FileStore {
  // Una carpeta por los dos primeros caracteres, así ninguna junta demasiados.
  const pathOf = (sha256: string) => join(root, sha256.slice(0, 2), checked(sha256));
  return {
    async save(data) {
      const sha256 = sha256Of(data);
      const path = pathOf(sha256);
      await mkdir(join(path, '..'), { recursive: true });
      const temporary = `${path}.${randomUUID()}.tmp`;
      await writeFile(temporary, data, { flag: 'wx' });
      await rename(temporary, path);
      return sha256;
    },
    read: async (sha256) =>
      readFile(pathOf(sha256)).then(
        (data) => new Uint8Array(data),
        () => undefined,
      ),
    remove: async (sha256) => rm(pathOf(sha256), { force: true }),
    async list(minAgeMs) {
      const names = await readdir(root, { recursive: true }).catch(() => []);
      const now = Date.now();
      const found = await Promise.all(
        names
          .map((name) => name.slice(name.lastIndexOf('/') + 1))
          .filter((name) => hexOnly.test(name))
          .map(async (name) => {
            const { mtimeMs } = await stat(pathOf(name));
            return now - mtimeMs >= minAgeMs ? name : undefined;
          }),
      );
      return found.filter((name) => name !== undefined);
    },
  };
}

// En la memoria, para las pruebas: no hay pedidos a medias, `list` devuelve todos.
export function memoryFiles(): FileStore {
  const files = new Map<string, Uint8Array>();
  return {
    async save(data) {
      const sha256 = sha256Of(data);
      files.set(sha256, new Uint8Array(data));
      return sha256;
    },
    read: async (sha256) => files.get(sha256),
    remove: async (sha256) => {
      files.delete(sha256);
    },
    list: async () => [...files.keys()],
  };
}
