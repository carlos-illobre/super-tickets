// Exportar, del lado del servidor (09 · R1; ADR-016): cuántas compras e ítems, y la planilla con sus
// dos hojas, que se lee de vuelta con SheetJS.
import { exportSummary } from '@super-tickets/shared/contracts/export';
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { diarcoRead, purchasesServer } from '../../testing/purchases.ts';

type Tools = Awaited<ReturnType<typeof purchasesServer>>;

// La planilla bajada, con sus hojas como renglones de valores (las fechas, como números de Excel).
async function download(tools: Tools) {
  const response = await tools.get('/api/export/spreadsheet.xlsx');
  const book = XLSX.read(new Uint8Array(await response.arrayBuffer()), { cellNF: true });
  const rows = (name: string) => {
    const sheet = book.Sheets[name] as XLSX.WorkSheet;
    const range = XLSX.utils.decode_range(sheet['!ref'] as string);
    return Array.from({ length: range.e.r + 1 }, (_, r) =>
      Array.from(
        { length: range.e.c + 1 },
        (_, c) => sheet[XLSX.utils.encode_cell({ r, c })]?.v ?? null,
      ),
    );
  };
  return { response, book, rows };
}

// Otra compra de Diarco, más tarde, con otro número, su primer renglón $ 400 más caro y un descuento
// de $ 100 sobre la compra entera: no cierra por $ 300.
const notBalanced = () => {
  const read = diarcoRead();
  return {
    ...read,
    time: '19:10',
    receiptNumber: '02809-00300000',
    lines: read.lines.map((line, index) =>
      index === 0 ? { ...line, amountCents: (line.amountCents as number) + 40_000 } : line,
    ),
    footerDiscounts: [{ name: 'Cupón', amountCents: 10_000 }],
  };
};

describe('la planilla', () => {
  it('export-E01, E05: el ticket de Diarco en «Compras» y sus 5 ítems; se llama super-tickets-2026-12-08.xlsx', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    const { response, book, rows } = await download(tools);
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Disposition')).toBe(
      'attachment; filename="super-tickets-2026-12-08.xlsx"',
    );
    expect(response.headers.get('Content-Type')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(book.SheetNames).toEqual(['Compras', 'Ítems']);
    const [titles, diarco] = rows('Compras');
    expect(titles).toEqual([
      'Fecha',
      'Hora',
      'Comercio',
      'CUIT',
      'Sucursal',
      'Comprobante',
      'Total',
      'Ahorro',
      'No cierra por',
    ]);
    expect(diarco).toEqual([
      46_362,
      expect.closeTo(18 / 24 + 54 / 1440, 10),
      'Diarco Barrio',
      '30-60737179-9',
      '383 · Av. San Martín 546',
      '02809-00202637',
      77_082.15,
      12_014.86,
      null,
    ]);
    // export-E01: las fechas se ven como fechas y la hora como hora.
    const compras = book.Sheets.Compras as XLSX.WorkSheet;
    expect([compras.A2?.w, compras.B2?.w]).toEqual(['06/12/2026', '18:54']);
    expect(rows('Ítems')).toHaveLength(6);
    await tools.server.close();
  });

  it('export-E03: el bife dice 2,06 kg a 25499, importe 52527,95 y el descuento de la carne, con su detalle', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    const { rows } = await download(tools);
    const [titles, ...items] = rows('Ítems');
    const bife = items.find((item) => item[6] === '17637') as unknown[];
    expect(
      Object.fromEntries((titles as string[]).map((title, index) => [title, bife[index]])),
    ).toEqual({
      Fecha: 46_362,
      Comercio: 'Diarco Barrio',
      Sucursal: '383 · Av. San Martín 546',
      Comprobante: '02809-00202637',
      Producto: 'Bife de chorizo en trozo',
      Descripción: 'Bife De Chorizo En Trozo x Kg',
      Código: '17637',
      Cantidad: 2.06,
      Unidad: 'kg',
      'Precio unitario': 25_499,
      Importe: 52_527.95,
      Descuentos: 7_879.2,
      // El nombre como lo imprime el ticket, y el importe.
      'Detalle de los descuentos': '15% En Cortes de Carne Vacuna Seleccionada −7.879,20',
      Pagado: 44_648.75,
    });
    await tools.server.close();
  });

  it('export-E06: la que no cierra dice 300 en «no cierra por»; la que cierra, vacío; de la más vieja a la más nueva', async () => {
    const tools = await purchasesServer();
    await tools.save(notBalanced());
    await tools.save(diarcoRead());
    const { rows } = await download(tools);
    const [, first, second] = rows('Compras');
    expect([first?.[5], first?.[8]]).toEqual(['02809-00202637', null]);
    expect([second?.[5], second?.[8]]).toEqual(['02809-00300000', 300]);
    expect(rows('Ítems')).toHaveLength(11);
    await tools.server.close();
  });

  it('export-E02: la columna del total suma como números', async () => {
    const tools = await purchasesServer();
    await tools.save(diarcoRead());
    await tools.save(notBalanced());
    const { book, rows } = await download(tools);
    const compras = book.Sheets.Compras as XLSX.WorkSheet;
    expect([compras.G2?.t, compras.G3?.t]).toEqual(['n', 'n']);
    const totals = rows('Compras')
      .slice(1)
      .map((row) => row[6] as number);
    expect(totals.reduce((sum, total) => sum + total, 0)).toBeGreaterThan(77_082.15);
    await tools.server.close();
  });

  it('export-R1.6: cuántas compras e ítems va a traer', async () => {
    const tools = await purchasesServer();
    expect(exportSummary.parse(await (await tools.get('/api/export/summary')).json())).toEqual({
      purchaseCount: 0,
      itemCount: 0,
    });
    await tools.save(diarcoRead());
    await tools.save(notBalanced());
    expect(await (await tools.get('/api/export/summary')).json()).toEqual({
      purchaseCount: 2,
      itemCount: 10,
    });
    await tools.server.close();
  });

  it('export-E04: sin compras, 409 empty; sin sesión, 401', async () => {
    const tools = await purchasesServer();
    const response = await tools.get('/api/export/spreadsheet.xlsx');
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'empty' });
    expect((await tools.server.request('/api/export/spreadsheet.xlsx')).status).toBe(401);
    expect((await tools.server.request('/api/export/summary')).status).toBe(401);
    await tools.server.close();
  });
});
