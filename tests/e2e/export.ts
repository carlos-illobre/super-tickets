// Exportar de punta a punta (E13 · ADR-006), al final de receipt.test.ts, con el mismo servidor:
// desde Más, cuánto trae (las dos compras de Diarco que quedaron, la de la cámara y la del mail) y
// «Bajar planilla», que se arma y se guarda como super-tickets-2026-12-08.xlsx, el día de las pruebas.
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { prepare, signIn } from './browser.ts';

export function exportSpreadsheet() {
  test('export-E07, E05: Exportar dice qué trae y «Bajar planilla» baja super-tickets-2026-12-08.xlsx', async ({
    context,
    page,
  }) => {
    await prepare(context);
    await signIn(page);
    await page
      .getByRole('navigation', { name: 'Menú' })
      .getByRole('button', { name: 'Más' })
      .click();
    await expect(page.getByRole('button', { name: /^Exportar/ })).toContainText(
      'Llevate todo en una planilla',
    );
    await page.getByRole('button', { name: /^Exportar/ }).click();
    const screen = page.getByRole('main', { name: 'Exportar' });

    // export-E07: cuánto trae y qué trae cada hoja, antes de bajarla.
    await expect(screen.locator('.counts')).toHaveText('2 compras · 10 ítems');
    await expect(screen.locator('.list .row b')).toHaveText([
      'Hoja «Compras» · 2 renglones',
      'Hoja «Ítems» · 10 renglones',
    ]);

    // export-E05: se baja con el nombre del día y es un Excel (un zip con su libro).
    const download = page.waitForEvent('download');
    await screen.getByRole('button', { name: 'Bajar planilla' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('super-tickets-2026-12-08.xlsx');
    const bytes = await readFile(await file.path());
    expect(bytes.subarray(0, 2).toString()).toBe('PK');
    expect(bytes.includes('xl/workbook.xml')).toBe(true);
    await expect(screen.getByRole('status')).toContainText(
      'Planilla bajadasuper-tickets-2026-12-08.xlsx',
    );
  });
}
