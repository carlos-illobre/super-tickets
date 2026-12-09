// Lo que decide el módulo sobre un ticket en curso (diseño de receipt-upload), sin tecnología: cómo se
// resume para Inicio, si una parte entra en el ticket y qué pasa con lo que quedó a medias al arrancar.
import type {
  Flag,
  ReadingStep,
  ReadPurchase,
} from '@supermercado/shared/contracts/receipt-reader';
import type { FailureCode, PendingReceipt } from '@supermercado/shared/contracts/receipt-upload';
import { type CheckOptions, checkPurchase, reviewReasons } from '@supermercado/shared/receipt';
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
  duplicate_of: string | null;
};

// La compra guardada de un repetido, como la dice su tarjeta (R5).
export type Previous = NonNullable<PendingReceipt['duplicate']>;

// La falla del lector como la ve la aplicación: la de una foto que no sirve dice por qué.
export function failureCode(failure: ReaderFailure | null): FailureCode | null {
  if (failure === null) return null;
  return failure.kind === 'unreadable' ? failure.detail : failure.kind;
}

// El primer motivo por el que está para revisar (R4.1), con la tolerancia vigente.
function reasonOf(draft: ReadPurchase, options: CheckOptions, manual: boolean) {
  const { flags, balance } = checkPurchase(draft, options);
  const [first] = reviewReasons({
    flags,
    date: draft.date,
    today: options.today,
    differenceCents: balance.differenceCents,
    manual,
  });
  return first ?? null;
}

export function toPendingReceipt(
  row: TicketRow,
  options: CheckOptions,
  previous: Previous | null = null,
): PendingReceipt {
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
    // Uno completado a mano conserva la falla de su lectura: es lo que lo distingue (R4.1).
    reason:
      row.state === 'to-review'
        ? reasonOf(draft as ReadPurchase, options, row.failure !== null)
        : null,
    canComplete: row.state === 'failed' && readSomething(draft),
    duplicate: row.state === 'duplicate' ? previous : null,
  };
}

// Un ticket sin CUIT (05 · R1.4): si su nombre es el de un comercio sin CUIT ya creado, va a ese
// comercio y el CUIT sin leer no lo manda a revisión; si no, se elige el comercio al revisarlo.
export function withoutTaxId(read: ReadPurchase, known: boolean): ReadPurchase {
  if (read.store.taxId !== null || read.store.tradeName === null) return read;
  const flags: Flag[] = read.flags.filter((flag) => flag.field !== 'store.taxId');
  return { ...read, flags: known ? flags : [...flags, { field: 'store', reason: 'no-tax-id' }] };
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

// «Completar a mano» (02 · R5.1) se ofrece si de la foto que no sirvió se leyó algo.
export function readSomething(read: ReadPurchase | null): read is ReadPurchase {
  if (read === null) return false;
  const { store, date, totalCents, lines } = read;
  return (
    [store.tradeName, store.taxId, date, totalCents].some((x) => x !== null) || lines.length > 0
  );
}
