// El peso del arranque de una aplicación armada: lo que la página carga de entrada (ella misma, sus
// scripts, estilos y lo que precarga), comprimido con gzip, tiene que quedar por debajo del máximo
// que da el proyecto. Lo demás se baja recién cuando se usa.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Los archivos .js y .css que nombra la página armada, una vez cada uno.
export const bootFiles = (page: string): string[] => [
  ...new Set(
    [...page.matchAll(/(?:src|href)="\/([^"]+\.(?:js|css))"/g)].map((m) => m[1] as string),
  ),
];

export function findHeavyBoot(dist: string, maxBytes: number): string[] {
  const page = readFileSync(join(dist, 'index.html'), 'utf8');
  const bytes = [page, ...bootFiles(page).map((file) => readFileSync(join(dist, file)))].reduce(
    (total, content) => total + gzipSync(content).length,
    0,
  );
  if (bytes <= maxBytes) return [];
  const kb = (value: number) => `${(value / 1024).toFixed(1)} KB`;
  return [`El arranque pesa ${kb(bytes)} con gzip (máximo ${kb(maxBytes)})`];
}
