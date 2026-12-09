// Que las pruebas busquen como la persona: por rol, nombre y texto, nunca por clase ni por
// selectores de CSS. Solo los conductores de cada pantalla (los kits) saben cómo está armado el
// HTML; las pruebas de las piezas (`piecesFolder`) sí miran sus clases.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { isTest, listFiles, readText } from './files.ts';

const byHtml =
  /\bquerySelector(All)?(<[^>]*>)?\(|\bclassList\.contains\(|\bgetElementsByClassName\(|\.closest\(/;

export function findHtmlInTests(root: string, folder: string, piecesFolder: string): string[] {
  if (!existsSync(join(root, folder))) return [];
  return listFiles(root, folder, ['.ts', '.tsx'])
    .filter((path) => isTest(path) && !path.startsWith(piecesFolder))
    .filter((path) => byHtml.test(readText(root, path)))
    .map((path) => `${path}: busca por el HTML; que lo haga su kit`);
}
