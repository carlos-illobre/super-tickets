// Leer un ticket con el lector elegido (ADR-009): corta a los 2 minutos, tilda los pasos una sola vez
// y en orden, convierte la transcripción y registra la lectura con su costo.
import { newId } from '@carlos-illobre/server-kit';
import type { ReadingStep, ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import type { Kysely } from 'kysely';
import type { Platform } from '../../platform/modules.ts';
import { toReadPurchase } from './convert.ts';
import { saveReading, updateEnding } from './data.ts';
import type { ReaderFailure, ReaderResult, ReceiptInput, ReceiptReader } from './reader.ts';
import { imageCount, missingSteps, unreadable } from './rules.ts';
import type { DB, ReceiptReaderEnding } from './tables.generated.ts';

export type ReadingOutcome =
  | { ok: true; purchase: ReadPurchase; readingId: string }
  | { ok: false; failure: ReaderFailure; partial: ReadPurchase | null; readingId: string };

export type ReadRequest = {
  onStep: (step: ReadingStep) => void;
  pendingReceiptId: string;
};

export type ReceiptReading = {
  read(input: ReceiptInput, request: ReadRequest): Promise<ReadingOutcome>;
  setEnding(readingId: string, ending: ReceiptReaderEnding, purchaseId?: string): Promise<void>;
};

// Cada paso se avisa una sola vez, aunque el lector lo repita.
function stepper(onStep: (step: ReadingStep) => void) {
  const done = new Set<ReadingStep>();
  const step = (each: ReadingStep) => {
    if (done.has(each)) return;
    done.add(each);
    onStep(each);
  };
  return { step, finish: () => missingSteps(done).forEach(step) };
}

// Una foto que no es un ticket, o que no se pudo leer (borrosa o cortada), es una lectura fallida
// (02 · R5.1).
function failureOf(result: ReaderResult, purchase: ReadPurchase | null): ReaderFailure | null {
  if (!result.ok) return result.failure;
  if (result.transcript.notAReceipt) return { kind: 'not-a-receipt' };
  const detail = unreadable(purchase as ReadPurchase);
  return detail === null ? null : { kind: 'unreadable', detail };
}

// Lo leído y cómo se registra.
function conclude(result: ReaderResult) {
  const purchase = result.transcript ? toReadPurchase(result.transcript) : null;
  const failure = failureOf(result, purchase);
  if (failure === null) return { purchase, failure, ending: 'pending-review' as const };
  const partial = failure.kind === 'not-a-receipt' ? null : purchase;
  return { purchase: partial, failure, ending: 'failed' as const };
}

export function createReading(
  platform: Platform,
  reader: ReceiptReader,
  limitMs: number,
): ReceiptReading {
  const db = platform.db as Kysely<DB>;
  const { clock } = platform;
  return {
    async read(input, request) {
      const startedAt = clock.now();
      const steps = stepper(request.onStep);
      const signal = AbortSignal.timeout(limitMs);
      const result = await reader.read(input, { signal, onStep: steps.step });
      const { purchase, failure, ending } = conclude(result);
      const readingId = newId(clock);
      await saveReading(db, {
        id: readingId,
        startedAt,
        reader: reader.id,
        model: result.model,
        imageCount: imageCount(input),
        durationMs: clock.now().getTime() - startedAt.getTime(),
        costMicroUsd: result.costMicroUsd,
        outcome: failure?.kind ?? 'read',
        ending,
        pendingReceiptId: request.pendingReceiptId,
        result: purchase,
      });
      if (failure !== null) return { ok: false, failure, partial: purchase, readingId };
      steps.finish();
      return { ok: true, purchase: purchase as ReadPurchase, readingId };
    },
    setEnding: (readingId, ending, purchaseId) =>
      updateEnding(db, readingId, ending, purchaseId ?? null),
  };
}
