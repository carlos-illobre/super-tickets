// Punto de entrada de los controles propios de pnpm check (ADR-007): elige el control, lo llama con
// las carpetas y los límites de Super Tickets y sale con su resultado. Los controles viven, con sus
// pruebas, en packages/checks y packages/storage; este archivo queda fuera de la cobertura
// (vitest.config.ts, ADR-006) porque no tiene lógica propia.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  findBrokenLinks,
  findCrowdedFolders,
  findFilesWithoutHeader,
  findHeavyBoot,
  findHtmlInTests,
  findLogicInViews,
  findLongFiles,
  findPhotoMetadata,
  findRawHtml,
  findUnexplainedExclusions,
} from '@carlos-illobre/checks';
import {
  findStaleTableTypes,
  type TableTypesTarget,
  writeTableTypes,
} from '@carlos-illobre/storage/table-types';
import { productsSchema } from '../src/server/modules/products/schema.ts';
import { purchasesSchema } from '../src/server/modules/purchases/schema.ts';
import { receiptReaderSchema } from '../src/server/modules/receipt-reader/schema.ts';
import { receiptUploadSchema } from '../src/server/modules/receipt-upload/schema.ts';
import { settingsSchema } from '../src/server/modules/settings/schema.ts';
import { signInSchema } from '../src/server/modules/sign-in/schema.ts';
import { storesSchema } from '../src/server/modules/stores/schema.ts';

const root = process.cwd();
// Las carpetas con código: las que miran los controles de tamaño y de comentario de cabecera.
const codeFolders = ['src', 'packages', 'tools', 'tests', 'deploy', '.github'];
const viewFolder = 'src/app/views';
// Cada módulo del servidor suma acá su esquema cuando nace.
const tableTypes: TableTypesTarget[] = [
  { schema: signInSchema, path: 'src/server/modules/sign-in/tables.generated.ts' },
  { schema: settingsSchema, path: 'src/server/modules/settings/tables.generated.ts' },
  { schema: storesSchema, path: 'src/server/modules/stores/tables.generated.ts' },
  { schema: productsSchema, path: 'src/server/modules/products/tables.generated.ts' },
  { schema: purchasesSchema, path: 'src/server/modules/purchases/tables.generated.ts' },
  {
    schema: receiptReaderSchema,
    path: 'src/server/modules/receipt-reader/tables.generated.ts',
  },
  {
    schema: receiptUploadSchema,
    path: 'src/server/modules/receipt-upload/tables.generated.ts',
  },
];

function boot(): string[] {
  const dist = join(mkdtempSync(join(tmpdir(), 'super-tickets-boot-')), 'app');
  const vite = join(root, 'src/app/node_modules/vite/bin/vite.js');
  execFileSync(process.execPath, [vite, 'build', '--outDir', dist], {
    cwd: join(root, 'src/app'),
    stdio: 'ignore',
  });
  return findHeavyBoot(dist, 60 * 1024);
}

const checks: Record<string, () => string[] | Promise<string[]>> = {
  links: () => findBrokenLinks(root, ['.']),
  sizes: () => [
    ...findLongFiles(root, {
      folders: ['src', 'packages', 'tools', 'tests'],
      extensions: ['.ts', '.tsx', '.css'],
      max: 250,
    }),
    ...findCrowdedFolders(root, { folders: ['src', 'packages', 'tools', 'tests'], max: 20 }),
  ],
  headers: () => findFilesWithoutHeader(root, codeFolders),
  views: () => [
    ...findLogicInViews(root, viewFolder),
    ...findHtmlInTests(root, 'src/app', `${viewFolder}/standard/ui`),
    ...findRawHtml(root, ['src/app', 'src/shared']),
  ],
  photos: () => findPhotoMetadata(root, 'tests/receipts'),
  coverage: () => findUnexplainedExclusions(root, 'vitest.config.ts'),
  boot,
  'db-types': async () => {
    if (!process.argv.includes('--write')) return findStaleTableTypes(root, tableTypes);
    await writeTableTypes(root, tableTypes);
    return [];
  },
};

const problems = (await checks[process.argv[2] ?? '']?.()) ?? [
  `control desconocido: ${process.argv[2]}`,
];
for (const problem of problems) console.error(problem);
process.exitCode = problems.length > 0 ? 1 : 0;
