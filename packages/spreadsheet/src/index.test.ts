// La planilla de Excel (ADR-016): números y fechas como números de Excel con su formato, los textos
// como texto aunque parezcan fórmulas, y las hojas en orden. Se lee de vuelta con SheetJS y se mira
// el XML de adentro.

import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { type Sheet, writeWorkbook } from './index.ts';

const purchases: Sheet = {
  name: 'Compras',
  columns: ['Fecha', 'Hora', 'Comercio', 'Total', 'No cierra por'],
  rows: [
    [
      { kind: 'date', value: '2026-12-06' },
      { kind: 'time', value: '18:54' },
      { kind: 'text', value: 'Diarco Barrio' },
      { kind: 'number', value: 77_082.15, format: '#,##0.00' },
      null,
    ],
  ],
};
const items: Sheet = {
  name: 'Ítems',
  columns: ['Descripción', 'Cantidad'],
  rows: [
    [
      { kind: 'text', value: '=HYPERLINK("http://x")' },
      { kind: 'number', value: 2.06, format: '0.###' },
    ],
    [{ kind: 'text', value: '+54 11' }, null],
    [{ kind: 'text', value: '-5' }, null],
    [{ kind: 'text', value: '@SUM(A1)' }, null],
  ],
};

const read = (bytes: Uint8Array) =>
  XLSX.read(bytes, { type: 'buffer', cellNF: true, cellStyles: true });

describe('la planilla', () => {
  it('escribe las hojas en orden, con los títulos arriba', () => {
    const book = read(writeWorkbook([purchases, items]));
    expect(book.SheetNames).toEqual(['Compras', 'Ítems']);
    expect(
      XLSX.utils.sheet_to_json(book.Sheets.Compras as XLSX.WorkSheet, { header: 1 })[0],
    ).toEqual(purchases.columns);
  });

  it('las fechas, las horas y los importes van como números con su formato; lo vacío, vacío', () => {
    const sheet = read(writeWorkbook([purchases])).Sheets.Compras as XLSX.WorkSheet;
    expect(sheet.A2).toMatchObject({ t: 'n', v: 46_362, z: 'dd/mm/yyyy', w: '06/12/2026' });
    expect(sheet.B2).toMatchObject({ t: 'n', z: 'hh:mm', w: '18:54' });
    expect(sheet.C2).toMatchObject({ t: 's', v: 'Diarco Barrio' });
    expect(sheet.D2).toMatchObject({ t: 'n', v: 77_082.15, z: '#,##0.00' });
    expect(sheet.E2).toBeUndefined();
    expect(sheet['!ref']).toBe('A1:E2');
  });

  it('un texto que empieza con =, +, - o @ queda como texto, nunca como fórmula', () => {
    const bytes = writeWorkbook([items]);
    const sheet = read(bytes).Sheets.Ítems as XLSX.WorkSheet;
    expect(
      [sheet.A2, sheet.A3, sheet.A4, sheet.A5].map((cell) => [cell?.t, cell?.v, cell?.f]),
    ).toEqual([
      ['s', '=HYPERLINK("http://x")', undefined],
      ['s', '+54 11', undefined],
      ['s', '-5', undefined],
      ['s', '@SUM(A1)', undefined],
    ]);
    expect(sheet.B2).toMatchObject({ t: 'n', v: 2.06, z: '0.###' });
    // Ninguna fórmula en el XML de la hoja.
    expect(sheetXml(bytes)).not.toContain('<f>');
  });

  it('el ancho de cada columna, el del texto más largo', () => {
    const sheet = read(writeWorkbook([purchases])).Sheets.Compras as XLSX.WorkSheet;
    expect(sheet['!cols']?.map((col) => col.wch)).toEqual([14, 14, 15, 14, 15]);
  });
});

// El XML de la primera hoja, sacado del zip.
function sheetXml(bytes: Uint8Array): string {
  const book = XLSX.CFB.read(bytes, { type: 'buffer' });
  const entry = XLSX.CFB.find(book, 'xl/worksheets/sheet1.xml');
  return new TextDecoder().decode(entry?.content as Uint8Array);
}
