// La forma de lo que entra y sale por /api/receipt-upload (diseño de receipt-upload): reservar un
// ticket, mandar sus partes y los tickets en curso. Lo validan el servidor al recibir y la aplicación
// al leer la respuesta.
import * as z from 'zod/mini';
import { maxQrTextLength } from '../fiscal-qr/index.ts';
import { readingSteps } from './receipt-reader.ts';

// Hasta 20 fotos por ticket, de hasta 2 MB cada una (03 · R1.3).
export const maxParts = 20;
export const maxPartBytes = 2 * 1024 * 1024;

export const reserveBody = z.object({
  partCount: z.int().check(z.minimum(1), z.maximum(maxParts)),
  // El texto del QR fiscal tal como se leyó en el celular; el servidor lo vuelve a interpretar.
  qrText: z.nullable(z.string().check(z.maxLength(maxQrTextLength))),
});
export const reserveResponse = z.object({ id: z.string() });

// Lo que vuelve sin cuerpo (204).
export const noContent = z.null();

// Por qué no se pudo leer o mandar (02 · R5; 03 · R1.3).
export const failureCode = z.enum([
  'not-a-receipt',
  'blurry',
  'cut',
  'no-credit',
  'no-key',
  'unavailable',
  'timeout',
  'refused',
  'invalid',
]);
export type FailureCode = z.infer<typeof failureCode>;

export const pendingState = z.enum([
  'sending',
  'reading',
  'to-review',
  'duplicate',
  'failed',
  'send-failed',
]);

export const pendingReceipt = z.object({
  id: z.string(),
  source: z.enum(['camera', 'mail']),
  state: pendingState,
  // Cuándo se cargó, en ISO.
  createdAt: z.string(),
  partCount: z.number(),
  stepsDone: z.array(z.enum(readingSteps)),
  failure: z.nullable(failureCode),
  // Lo leído que se muestra en el ticket para revisar: el comercio y el total, si se leyeron.
  store: z.nullable(z.string()),
  totalCents: z.nullable(z.number()),
});
export type PendingReceipt = z.infer<typeof pendingReceipt>;

// GET /pending: los tickets en curso, el más nuevo arriba (R2.2).
export const pendingResponse = z.object({ receipts: z.array(pendingReceipt) });

// El tema `receipt-upload` del canal en tiempo real (ADR-017): cada ticket que cambia, como lo ve
// Inicio, o el que ya no está en curso.
export const receiptUploadTopic = 'receipt-upload';
export const receiptChanged = z.union([
  z.object({ receipt: pendingReceipt }),
  z.object({ removed: z.string() }),
]);
export type ReceiptChanged = z.infer<typeof receiptChanged>;

export type ReceiptUploadErrorCode =
  | 'not-found'
  | 'not-sending'
  | 'not-a-photo'
  | 'unreadable'
  | 'too-large'
  | 'reading'
  | 'not-retryable'
  | 'not-failed';
