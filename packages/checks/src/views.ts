// Que la vista solo muestre: en las carpetas de vistas no se usa fetch, temporizadores,
// localStorage ni history (eso es de los modelos), y cada useState o useRef dice con `// vista:`
// por qué es de cómo se ve (en el mismo renglón o arriba de los que van seguidos). Los conductores
// de las pruebas (`*-kit.ts`, `kit.ts`) y las pruebas no cuentan.
// `pending` dice qué archivos todavía no se separaron: esos no fallan, pero si uno ya quedó limpio
// hay que sacarlo de la lista, así solo se achica.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isTest, listFiles, readText } from './files.ts';

const globals = /\bfetch\(|\bsetTimeout\(|\bsetInterval\(|\blocalStorage\b|\bhistory\./;
const state = /\buse(State|Ref)\b[(<]/;
const note = /\/\/ vista:/;

// Los renglones con estado sin su `// vista:`.
function unmarked(text: string): number[] {
  const lines = text.split('\n');
  return lines.flatMap((line, index) => {
    if (!state.test(line) || note.test(line)) return [];
    let above = index - 1;
    while (above >= 0 && state.test(lines[above] as string) && !note.test(lines[above] as string))
      above -= 1;
    return note.test(lines[above] ?? '') ? [] : [index + 1];
  });
}

const problemsOf = (text: string): string[] => [
  ...(globals.test(text) ? ['usa fetch, temporizadores, localStorage o history'] : []),
  ...unmarked(text).map((line) => `renglón ${line}: estado sin «// vista:» que diga por qué`),
];

export function findLogicInViews(
  root: string,
  viewFolder: string,
  pending: readonly string[] = [],
): string[] {
  const files = existsSync(join(root, viewFolder))
    ? listFiles(root, viewFolder, ['.ts', '.tsx']).filter(
        (path) => !isTest(path) && !/kit\.tsx?$/.test(path),
      )
    : [];
  const problems = files
    .filter((path) => !pending.includes(path))
    .flatMap((path) =>
      problemsOf(readText(root, path)).map(
        (problem) => `${path}: ${problem} (la vista solo muestra)`,
      ),
    );
  const clean = pending.filter(
    (path) => files.includes(path) && problemsOf(readText(root, path)).length === 0,
  );
  return [
    ...problems,
    ...clean.map((path) => `${path}: ya está separado; sacalo de la lista de pendientes`),
    ...pending
      .filter((path) => !files.includes(path))
      .map((path) => `${path}: no existe; sacalo de la lista de pendientes`),
  ];
}
