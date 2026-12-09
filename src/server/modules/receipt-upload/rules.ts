// Lo que decide el módulo sobre un ticket en curso (diseño de receipt-upload), sin tecnología: cómo se
// resume para Inicio, si una parte entra en el ticket y qué pasa con lo que quedó a medias al arrancar.
import type { ReadingStep, ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import type { FailureCode, PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';
import type { ReaderFailure } from '../receipt-reader/index.ts';

export type TicketRow = {
  id: string;
  source: 'camera' | 'mail';
  state: PendingReceipt['state'];
  steps_done: string[];
  failure: unknown;
  draft: unknown;
  part_count: number;
  read_attempts: number;
  created_at: Date;
};

// La falla del lector como la ve la aplicación: la de una foto que no sirve dice por qué.
export function failureCode(failure: ReaderFailure | null): FailureCode | null {
  if (failure === null) return null;
  return failure.kind === 'unreadable' ? failure.detail : failure.kind;
}

export function toPendingReceipt(row: TicketRow): PendingReceipt {
  const draft = row.draft as ReadPurchase | null;
  return {
    id: row.id,
    source: row.source,
    state: row.state,
    createdAt: row.created_at.toISOString(),
    partCount: row.part_count,
    stepsDone: row.steps_done as ReadingStep[],
    failure: failureCode(row.failure as ReaderFailure | null),
    store: draft?.store.tradeName ?? null,
    totalCents: draft?.totalCents ?? null,
  };
}

// Una parte entra si el ticket no pasa su tope con ella (sin contar la que reemplaza).
export const fitsInTicket = (otherBytes: number, newBytes: number, maxBytes: number): boolean =>
  otherBytes + newBytes <= maxBytes;

// Al arrancar, un ticket que quedó leyéndose se vuelve a leer, salvo que ya se haya mandado a leer
// las veces del tope: ese falla, así un ticket que tumba el servidor no se paga en cada arranque.
export const onRestart = (row: Pick<TicketRow, 'read_attempts'>, maxAttempts: number) =>
  row.read_attempts >= maxAttempts ? ('fail' as const) : ('read' as const);

// Las lecturas que no terminaron se reintentan (02 · R5.2); una foto que no sirve, no: se saca otra
// (R5.1).
export const retryableRead = (failure: ReaderFailure): boolean =>
  !['not-a-receipt', 'unreadable'].includes(failure.kind);
