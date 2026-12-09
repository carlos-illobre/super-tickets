// Que la aplicación nunca arme HTML con texto ni ponga estilos en el HTML: todo se dibuja con el
// marco de la vista, y lo que llega de afuera (lo leído de un ticket, un mail) nunca se vuelve HTML.
// Las pruebas sí pueden armar HTML para probar.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isTest, listFiles, readText } from './files.ts';

// Las formas de meter HTML (también las nuevas, como setHTMLUnsafe) y de poner estilos en el HTML.
const forbidden =
  /\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write(ln)?|srcdoc|createContextualFragment|setHTMLUnsafe|parseFromString|cssText)\b|setAttribute\(\s*['"`]style['"`]/;

export function findRawHtml(root: string, folders: readonly string[]): string[] {
  return folders
    .filter((folder) => existsSync(join(root, folder)))
    .flatMap((folder) => listFiles(root, folder, ['.ts', '.tsx']))
    .filter((path) => !isTest(path))
    .flatMap((path) =>
      readText(root, path)
        .split('\n')
        .flatMap((line, index) =>
          forbidden.test(line)
            ? [`${path}:${index + 1}: no se arma HTML con texto ni estilos en el HTML`]
            : [],
        ),
    );
}
