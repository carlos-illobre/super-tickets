// Los tamaños del código: el máximo de líneas por archivo y de archivos por carpeta. Pasado el
// límite de una carpeta, los archivos se agrupan por concepto en subcarpetas. Las pruebas no
// cuentan en las carpetas.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isTest, listFiles, readText } from './files.ts';
import { listSourceCode } from './source-code.ts';

export type FileLimit = { folders: readonly string[]; extensions: readonly string[]; max: number };

export function findLongFiles(root: string, { folders, extensions, max }: FileLimit): string[] {
  return folders
    .filter((dir) => existsSync(join(root, dir)))
    .flatMap((dir) => listFiles(root, dir, extensions))
    .map((path) => ({ path, lines: readText(root, path).split('\n').length }))
    .filter(({ lines }) => lines > max)
    .map(({ path, lines }) => `${path}: ${lines} líneas (máximo ${max})`);
}

export type FolderLimit = { folders: readonly string[]; max: number };

export function findCrowdedFolders(root: string, { folders, max }: FolderLimit): string[] {
  const counts = new Map<string, number>();
  for (const path of listSourceCode(root, folders).filter((file) => !isTest(file))) {
    counts.set(dirname(path), (counts.get(dirname(path)) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count > max)
    .map(
      ([folder, count]) => `${folder}: ${count} archivos (máximo ${max}): agrupalos por concepto`,
    );
}
