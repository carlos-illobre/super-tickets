import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { findHeavyBoot } from './boot.ts';
import { findFilesWithoutHeader } from './headers.ts';
import { findBrokenLinks } from './links.ts';
import { findCrowdedFolders, findLongFiles } from './sizes.ts';
import { project } from './testing.ts';

describe('findBrokenLinks', () => {
  it('avisa solo los enlaces relativos a archivos que no existen', () => {
    const root = project({
      'docs/a.md': '[bien](b.md) [con ancla](b.md#x) [afuera](https://x.org) [mal](c.md)',
      'docs/b.md': '',
      'docs/notes.txt': '[no es markdown](nada.md)',
      'node_modules/x/README.md': '[roto](nada.md)',
    });
    expect(findBrokenLinks(root, ['.'])).toEqual(['docs/a.md: c.md']);
  });
});

describe('findLongFiles', () => {
  it('avisa los archivos que pasan el máximo de líneas, en las carpetas y extensiones dadas', () => {
    const long = 'x\n'.repeat(10);
    const root = project({ 'src/long.ts': long, 'src/short.ts': 'x', 'src/long.md': long });
    const limit = { folders: ['src', 'missing'], extensions: ['.ts'], max: 10 };
    expect(findLongFiles(root, limit)).toEqual(['src/long.ts: 11 líneas (máximo 10)']);
  });
});

describe('findCrowdedFolders', () => {
  it('avisa las carpetas de código con más archivos que el máximo, sin contar las pruebas', () => {
    const files: Record<string, string> = { 'docs/a.md': '', 'README.md': '' };
    for (let i = 0; i <= 3; i++) files[`src/big/f${i}.ts`] = '';
    for (let i = 0; i < 3; i++) {
      files[`src/ok/f${i}.ts`] = '';
      files[`src/ok/f${i}.test.ts`] = '';
    }
    expect(findCrowdedFolders(project(files), { folders: ['src', 'docs'], max: 3 })).toEqual([
      'src/big: 4 archivos (máximo 3): agrupalos por concepto',
    ]);
  });
});

describe('findFilesWithoutHeader', () => {
  it('avisa el código que no empieza con un comentario; las pruebas y la documentación no', () => {
    const root = project({
      'vitest.config.ts': '// configura las pruebas\nexport {};',
      'package.json': '{}',
      'pnpm-lock.yaml': 'lockfileVersion: 9',
      'src/a.ts': '// se encarga de a\nexport {};',
      'src/b.ts': 'export {};',
      'src/b.test.ts': 'export {};',
      'src/empty.ts': '',
      'src/c.css': '/* los colores */',
      'deploy/x.sh': '#!/bin/bash\n# despliega\necho',
      'deploy/server.Dockerfile': '# syntax=docker/dockerfile:1\nFROM node',
      'deploy/page.html': '<!doctype html>\n<!-- la página vacía -->',
      'docs/sin.md': 'nada',
    });
    expect(findFilesWithoutHeader(root, ['src', 'deploy', 'docs', 'missing'])).toEqual([
      'src/b.ts: falta el comentario que dice de qué se encarga',
      'src/empty.ts: falta el comentario que dice de qué se encarga',
      'deploy/server.Dockerfile: falta el comentario que dice de qué se encarga',
    ]);
  });
});

describe('findHeavyBoot', () => {
  const page =
    '<script src="/theme-boot.js"></script><script type="module" src="/assets/main.js"></script><link rel="stylesheet" href="/assets/main.css"><link rel="modulepreload" href="/assets/main.js"><link rel="icon" href="/icons/i.png">';

  it('cuenta la página y lo que carga de entrada, una vez cada uno; si no pasa el máximo, nada', () => {
    const light = project({
      'index.html': page,
      'theme-boot.js': 'x',
      'assets/main.js': 'x',
      'assets/main.css': 'y',
    });
    expect(findHeavyBoot(light, 1024)).toEqual([]);
  });

  it('avisa si lo de entrada pasa el máximo con gzip', () => {
    // Bytes al azar: gzip casi no los achica.
    const noise = randomBytes(4096).toString('base64');
    const heavy = project({
      'index.html': page,
      'theme-boot.js': '',
      'assets/main.js': noise,
      'assets/main.css': '',
    });
    expect(findHeavyBoot(heavy, 1024)).toEqual([
      expect.stringMatching(/^El arranque pesa .* KB con gzip \(máximo 1\.0 KB\)$/),
    ]);
  });
});
