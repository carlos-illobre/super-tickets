// Escribir una planilla de Excel (`.xlsx`) con SheetJS (ADR-016), sin nada del negocio: hojas con un
// renglón de títulos y renglones de celdas tipadas. Los números y las fechas van como números de
// Excel con su formato, así la planilla los suma y los ordena; los textos, siempre como texto, nunca
// como fórmula, aunque empiecen con `=`, `+`, `-` o `@` (contra la inyección de fórmulas).
import * as XLSX from 'xlsx';

export type Cell =
  // Un número con su formato de Excel: `#,##0.00` para importes, `0.###` para cantidades.
  | { kind: 'number'; value: number; format: string }
  // Una fecha `YYYY-MM-DD`, que se ve `dd/mm/yyyy`.
  | { kind: 'date'; value: string }
  // Una hora `HH:mm`, que se ve `hh:mm`.
  | { kind: 'time'; value: string }
  | { kind: 'text'; value: string }
  // Vacía.
  | null;

export type Sheet = { name: string; columns: string[]; rows: Cell[][] };

const dayMs = 86_400_000;
// El día 0 de las fechas de Excel (con su 29 de febrero de 1900, que no existió).
const excelEpoch = Date.UTC(1899, 11, 30);

// El número de día de Excel de una fecha, sin pasar por la zona horaria de la máquina.
const excelDay = (date: string) => (Date.parse(`${date}T00:00:00Z`) - excelEpoch) / dayMs;

// La fracción del día de una hora.
const excelTime = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return (hours * 60 + minutes) / (24 * 60);
};

function cellOf(cell: Cell): XLSX.CellObject | undefined {
  if (cell === null) return undefined;
  switch (cell.kind) {
    case 'number':
      return { t: 'n', v: cell.value, z: cell.format };
    case 'date':
      return { t: 'n', v: excelDay(cell.value), z: 'dd/mm/yyyy' };
    case 'time':
      return { t: 'n', v: excelTime(cell.value), z: 'hh:mm' };
    case 'text':
      return { t: 's', v: cell.value };
  }
}

function sheetOf({ columns, rows }: Sheet): XLSX.WorkSheet {
  const sheet: XLSX.WorkSheet = {};
  const all: Cell[][] = [columns.map((value) => ({ kind: 'text', value })), ...rows];
  all.forEach((row, r) => {
    row.forEach((cell, c) => {
      const written = cellOf(cell);
      if (written) sheet[XLSX.utils.encode_cell({ r, c })] = written;
    });
  });
  sheet['!ref'] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: all.length - 1, c: columns.length - 1 },
  });
  // El ancho de cada columna, el de su título o el de su texto más largo.
  sheet['!cols'] = columns.map((title, c) => ({
    wch: Math.max(title.length, ...rows.map((row) => widthOf(row[c] ?? null))) + 2,
  }));
  return sheet;
}

const widthOf = (cell: Cell) =>
  cell === null ? 0 : cell.kind === 'text' ? Math.min(cell.value.length, 60) : 12;

// Los bytes del `.xlsx`, con las hojas en orden.
export function writeWorkbook(sheets: Sheet[]): Uint8Array {
  const book = XLSX.utils.book_new();
  for (const sheet of sheets) XLSX.utils.book_append_sheet(book, sheetOf(sheet), sheet.name);
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx', compression: true }) as Uint8Array;
}
