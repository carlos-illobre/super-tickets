// Los textos de Exportar (09; maqueta 3, `export`), en castellano.
const count = (n: number, one: string, many: string) =>
  `${n.toLocaleString('es-AR')} ${n === 1 ? one : many}`;

export const texts = {
  screen: 'Exportar',
  headline: 'Todas tus compras y sus ítems, en una planilla de Excel',
  // «148 compras · 1.206 ítems» (R1.6).
  counts: (purchases: number, items: number) =>
    `${count(purchases, 'compra', 'compras')} · ${count(items, 'ítem', 'ítems')}`,
  opens: 'Se abre en Excel y en Google Sheets.',
  empty: 'Todavía no hay compras para exportar',
  whatItHas: 'Qué trae',
  purchasesSheet: (n: number) => `Hoja «Compras» · ${count(n, 'renglón', 'renglones')}`,
  purchasesColumns:
    'Una por renglón, de la más vieja a la más nueva: fecha, hora, comercio, CUIT, sucursal, comprobante, total, ahorro y «no cierra por».',
  itemsSheet: (n: number) => `Hoja «Ítems» · ${count(n, 'renglón', 'renglones')}`,
  itemsColumns:
    'Uno por renglón: fecha, comercio, sucursal, comprobante, producto, descripción del ticket, código, cantidad, unidad, precio unitario, importe, descuentos y lo pagado.',
  noCopies: 'Las copias de los tickets no van.',
  download: 'Bajar planilla',
  building: 'Armando la planilla…',
  downloaded: 'Planilla bajada',
  downloadFailed: 'No se pudo bajar la planilla. Revisá la conexión.',
  failed: 'No se pudo traer lo que hay para exportar. Revisá la conexión.',
  retry: 'Reintentar',
};
