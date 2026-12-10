// Lo que el módulo decide con lo que devuelve un lector (ADR-009): los pasos que faltan tildar,
// cuántas imágenes se mandaron a leer y si una foto no se pudo leer. Sin tecnología.
import {
  type ReadingStep,
  type ReadPurchase,
  readingSteps,
} from '@super-tickets/shared/contracts/receipt-reader';
import type { ReceiptInput } from './reader.ts';

// Los pasos que quedan por tildar al terminar bien, en orden: los que el lector no informó (02 ·
// E28: uno que no los informa los tilda todos juntos) y siempre «Comprobar el total».
export const missingSteps = (done: ReadonlySet<ReadingStep>): ReadingStep[] =>
  readingSteps.filter((step) => !done.has(step));

// Cuántas imágenes se mandaron a leer: un PDF cuenta sus páginas; el texto de un mail, ninguna.
export function imageCount(input: ReceiptInput): number {
  if (input.kind === 'images') return input.images.length;
  if (input.kind === 'pdf') return input.pageCount;
  return 0;
}

// Los datos de un renglón que se cuentan para saber si se leyó: descripción, cantidad, precio e
// importe.
const lineFields = ['description', 'quantityMilli', 'unitPriceCents', 'amountCents'] as const;

// Si la foto no se pudo leer (ADR-010, «El tiempo y las fallas»): sin comercio, fecha ni total, o con
// casi todo vacío. Borrosa, si se leyó casi nada: más de la mitad de los datos de los renglones
// vacíos, o ni renglones ni comercio, fecha y total. Cortada, si se leyeron los renglones pero ni el
// encabezado ni el total (faltan las puntas del ticket).
export function unreadable(read: ReadPurchase): 'blurry' | 'cut' | null {
  const values = read.lines.flatMap((line) => lineFields.map((field) => line[field]));
  const empty = values.filter((value) => value === null).length;
  const noEdges = read.store.tradeName === null && read.date === null && read.totalCents === null;
  if (empty * 2 > values.length || (noEdges && values.length === 0)) return 'blurry';
  return noEdges ? 'cut' : null;
}
