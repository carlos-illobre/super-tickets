// La fachada de Exportar (diseño de export; ADR-016): sin tablas. Lee todas las compras por la
// fachada de `purchases` y arma la planilla con `packages/spreadsheet`: cuántas compras e ítems trae
// (09 · R1.6) y el archivo (R1.1), con la fecha de hoy en Argentina en el nombre.
import { fail } from '@carlos-illobre/server-kit';
import { writeWorkbook } from '@carlos-illobre/spreadsheet';
import type { ExportSummary } from '@super-tickets/shared/contracts/export';
import { localDate } from '@super-tickets/shared/time';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { Purchases } from '../purchases/index.ts';
import { fileName, sheetsOf } from './rules.ts';

export type ExportDeps = { purchases: Pick<Purchases, 'allForExport' | 'exportCounts'> };

const path = '/api/export';

function addRoutes({ http, sessions, clock }: Platform, { purchases }: ExportDeps) {
  http.get(`${path}/summary`, sessions.required, async (c) =>
    c.json((await purchases.exportCounts()) satisfies ExportSummary),
  );

  http.get(`${path}/spreadsheet.xlsx`, sessions.required, async (c) => {
    const all = await purchases.allForExport();
    if (all.length === 0) return fail(c, 409, 'empty');
    const bytes = writeWorkbook(sheetsOf(all));
    return c.body(bytes as unknown as string, 200, {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${fileName(localDate(clock.now()))}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
  });
}

export const exportModule = (deps: ExportDeps): ServerModule => ({
  name: 'export',
  register: (platform) => addRoutes(platform, deps),
});
