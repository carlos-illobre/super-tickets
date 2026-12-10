// La interfaz de un lector de tickets (ADR-009): recibe el ticket y devuelve su transcripción, sin
// convertir ni controlar nada. Lo cumple cada adaptador de src/server/adapters/receipt-readers/.
import type { Transcript } from '@super-tickets/shared/contracts/receipt-reader';

// Lo que recibe un lector (02 · R1.1): las imágenes de un ticket en orden, un PDF entero o el texto
// de un mail.
export type ReceiptInput =
  | { kind: 'images'; images: readonly { bytes: Uint8Array; mediaType: 'image/jpeg' }[] }
  | { kind: 'pdf'; bytes: Uint8Array; pageCount: number }
  | { kind: 'text'; text: string };

// Los dos primeros pasos los informa el lector, si puede; el tercero lo tilda el módulo al terminar
// (02 · R1.6; 03 · R2.9).
export type ReaderStep = 'store-and-date' | 'lines-and-discounts';

export type ReadOptions = {
  // El módulo corta a los 2 minutos (02 · R5.3).
  signal: AbortSignal;
  onStep: (step: ReaderStep) => void;
};

// Por qué no se pudo leer (02 · R5): la imagen no sirve (R5.1) o la lectura no terminó (R5.2).
// `refused` (el modelo se negó) e `invalid` (contestó algo que no es una transcripción) no están en
// ADR-009: se muestran como «No se pudo leer este ticket», con «Reintentar».
export type ReaderFailure =
  | { kind: 'not-a-receipt' }
  | { kind: 'unreadable'; detail: 'blurry' | 'cut' }
  | { kind: 'no-credit' }
  | { kind: 'no-key' }
  | { kind: 'unavailable' }
  | { kind: 'timeout' }
  | { kind: 'refused' }
  | { kind: 'invalid' };

export type ReaderResult =
  | { ok: true; transcript: Transcript; costMicroUsd: number; model: string }
  | {
      ok: false;
      failure: ReaderFailure;
      transcript?: Transcript;
      costMicroUsd: number;
      model: string;
    };

export interface ReceiptReader {
  readonly id: 'ai' | 'ocr';
  // Si no informa los pasos, se tildan juntos al terminar (02 · E28).
  readonly reportsSteps: boolean;
  read(input: ReceiptInput, options: ReadOptions): Promise<ReaderResult>;
}
