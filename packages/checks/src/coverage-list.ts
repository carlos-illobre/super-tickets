// La lista corta de archivos fuera de la cobertura: cada archivo nombrado en el `exclude` de la
// cobertura tiene que existir y llevar su porqué en un comentario, arriba o en el mismo renglón.
// Los patrones con `*` (las pruebas, las configuraciones) no son código que se deja sin probar.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readText } from './files.ts';

const entry = /^\s*'([^']+)',?\s*(\/\/.*)?$/;
const isComment = (line: string) => /^\s*\/\//.test(line);

// Los renglones entre `exclude: [` (dentro de `coverage`) y su `]`.
function excludeLines(text: string): string[] {
  const lines = text.split('\n');
  const coverage = lines.findIndex((line) => /\bcoverage\s*:/.test(line));
  const start = lines.findIndex(
    (line, index) => index > coverage && /\bexclude\s*:\s*\[/.test(line),
  );
  if (coverage < 0 || start < 0) return [];
  const end = lines.findIndex((line, index) => index > start && /^\s*\]/.test(line));
  return lines.slice(start + 1, end);
}

export function findUnexplainedExclusions(root: string, configPath: string): string[] {
  const lines = excludeLines(readText(root, configPath));
  return lines.flatMap((line, index) => {
    const [, path, trailing] = entry.exec(line) ?? [];
    if (!path || path.includes('*')) return [];
    const explained = trailing !== undefined || isComment(lines[index - 1] ?? '');
    return [
      ...(explained
        ? []
        : [`${configPath}: ${path} queda fuera de la cobertura sin decir por qué`]),
      ...(existsSync(join(root, path))
        ? []
        : [`${configPath}: ${path} no existe; sacalo de la lista`]),
    ];
  });
}
