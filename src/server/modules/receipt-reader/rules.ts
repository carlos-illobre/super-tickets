// Lo que el módulo decide con lo que devuelve un lector (ADR-009): los pasos que faltan tildar y
// cuántas imágenes se mandaron a leer. Sin tecnología.
import { type ReadingStep, readingSteps } from '@supermercado/shared/contracts/receipt-reader';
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
