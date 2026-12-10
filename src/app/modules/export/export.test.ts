// Exportar (09 · pantalla 1, R1.1, R1.5, R1.6; maqueta 3): desde Más, cuánto trae y qué trae cada
// hoja, «Bajar planilla» que se arma y se guarda con su nombre, y lo apagado.
import { act, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openSignedIn } from '../../testing/open.ts';
import { fakeServer, type Routes } from '../../testing/server.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { exportKit } from '../../views/standard/export/export-kit.ts';

const summary = 'GET /api/export/summary';
const file = 'GET /api/export/spreadsheet.xlsx';
const xlsx = () =>
  new Response(new Uint8Array([80, 75, 3, 4]), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
  });

async function openExport(routes: Routes) {
  const server = fakeServer(routes);
  await openSignedIn();
  await frameKit.go('Más');
  await frameKit.openExport();
  await waitFor(() => expect(frameKit.screen()).toBe('Exportar'));
  return server;
}

// Lo que se guardó en el celular: el nombre del enlace que se tocó.
let saved: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-08T15:00:00Z'));
  saved = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Exportar', () => {
  it('export-E07: desde Más («Llevate todo en una planilla»), qué trae cada hoja y «148 compras · 1.206 ítems»', async () => {
    await openExport({ [summary]: [200, { purchaseCount: 148, itemCount: 1206 }] });
    expect(frameKit.tabs()[4]).toEqual({ name: 'Más', current: true });
    await waitFor(() => expect(exportKit.counts()).toBe('148 compras · 1.206 ítems'));
    expect(exportKit.sheets()).toEqual([
      [
        'Hoja «Compras» · 148 renglones',
        'Una por renglón, de la más vieja a la más nueva: fecha, hora, comercio, CUIT, sucursal, comprobante, total, ahorro y «no cierra por».',
      ],
      [
        'Hoja «Ítems» · 1.206 renglones',
        'Uno por renglón: fecha, comercio, sucursal, comprobante, producto, descripción del ticket, código, cantidad, unidad, precio unitario, importe, descuentos y lo pagado.',
      ],
    ]);
    expect(exportKit.canDownload()).toBe(true);
  });

  it('export-E05: «Bajar planilla» la arma, la guarda como super-tickets-2026-12-08.xlsx y dice que se bajó', async () => {
    let answer = (_: Response) => undefined as unknown;
    const server = await openExport({
      [summary]: [200, { purchaseCount: 1, itemCount: 5 }],
      [file]: () => new Promise<Response>((resolve) => (answer = resolve as typeof answer)),
    });
    await waitFor(() => expect(exportKit.counts()).toBe('1 compra · 5 ítems'));
    expect(exportKit.sheets()[0]?.[0]).toBe('Hoja «Compras» · 1 renglón');
    void exportKit.download();
    await waitFor(() => expect(exportKit.button()).toBe('Armando la planilla…'));
    expect(exportKit.canDownload()).toBe(false);
    act(() => void answer(xlsx()));
    await waitFor(() =>
      expect(exportKit.downloaded()).toBe('Planilla bajadasuper-tickets-2026-12-08.xlsx'),
    );
    expect(saved).toEqual(['super-tickets-2026-12-08.xlsx']);
    expect(exportKit.button()).toBe('Bajar planilla');
    expect(server.asked()).toContain(file);
  });

  it('export-E04: sin compras, «Bajar planilla» apagado y «Todavía no hay compras para exportar»', async () => {
    await openExport({ [summary]: [200, { purchaseCount: 0, itemCount: 0 }] });
    await waitFor(() => expect(exportKit.counts()).toBe('Todavía no hay compras para exportar'));
    expect(exportKit.sheets()).toEqual([]);
    expect(exportKit.canDownload()).toBe(false);
  });

  it('export-R1.5: sin conexión, apagado', async () => {
    const server = await openExport({ [summary]: [200, { purchaseCount: 1, itemCount: 5 }] });
    await waitFor(() => expect(exportKit.canDownload()).toBe(true));
    act(() => server.goOffline());
    expect(exportKit.canDownload()).toBe(false);
  });

  it('si no se pudo bajar, lo dice y vuelve a contar (si ya no hay compras, queda apagado)', async () => {
    const server = await openExport({
      [summary]: [200, { purchaseCount: 1, itemCount: 5 }],
      [file]: [409, { error: 'empty' }],
    });
    await waitFor(() => expect(exportKit.canDownload()).toBe(true));
    server.set(summary, [200, { purchaseCount: 0, itemCount: 0 }]);
    await exportKit.download();
    await waitFor(() =>
      expect(frameKit.notice()).toBe('No se pudo bajar la planilla. Revisá la conexión.'),
    );
    await waitFor(() => expect(exportKit.canDownload()).toBe(false));
    expect(saved).toEqual([]);
  });

  it('si no pudo traer cuánto hay, lo dice y «Reintentar» lo trae', async () => {
    const server = await openExport({ [summary]: [500, { error: 'internal' }] });
    await waitFor(() =>
      expect(exportKit.failed()).toBe(
        'No se pudo traer lo que hay para exportar. Revisá la conexión.',
      ),
    );
    server.set(summary, [200, { purchaseCount: 2, itemCount: 10 }]);
    await exportKit.retry();
    await waitFor(() => expect(exportKit.counts()).toBe('2 compras · 10 ítems'));
  });
});
