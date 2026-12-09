// La forma de lo que entra y sale por /api/receipt-upload (diseño de receipt-upload): reservar un
// ticket, mandar sus partes y los tickets en curso. Lo validan el servidor al recibir y la aplicación
// al leer la respuesta.
import * as z from 'zod/mini';
import { maxQrTextLength } from '../fiscal-qr/index.ts';
import { reviewReasonCodes } from '../receipt/review.ts';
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
  // Por qué está para revisar (R4.1): el primer motivo, y por cuánto no cierra.
  reason: z.nullable(z.object({ code: z.enum(reviewReasonCodes), cents: z.nullable(z.number()) })),
});
export type PendingReceipt = z.infer<typeof pendingReceipt>;

// Un aviso sin ver (R2.3, R2.6): por ahora, el de un ticket que se guardó solo, con lo que dice
// «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran».
export const notice = z.object({
  id: z.string(),
  kind: z.literal('saved'),
  purchaseId: z.string(),
  summary: z.object({
    storeName: z.string(),
    // `YYYY-MM-DD`
    date: z.string(),
    totalCents: z.number(),
    productCount: z.number(),
    notBalancedByCents: z.nullable(z.number()),
  }),
});
export type Notice = z.infer<typeof notice>;

// GET /pending: los tickets en curso, el más nuevo arriba (R2.2), y los avisos sin ver, el más viejo
// primero.
export const pendingResponse = z.object({
  receipts: z.array(pendingReceipt),
  notices: z.array(notice),
});

export type PendingResponse = z.infer<typeof pendingResponse>;

// POST /notices/seen: los avisos que ya se mostraron.
export const seenBody = z.object({ ids: z.array(z.uuid()).check(z.maxLength(100)) });

// El tema `receipt-upload` del canal en tiempo real (ADR-017): cada ticket que cambia, como lo ve
// Inicio, el que ya no está en curso, o el aviso de uno que se guardó.
export const receiptUploadTopic = 'receipt-upload';
export const receiptChanged = z.union([
  z.object({ receipt: pendingReceipt }),
  z.object({ removed: z.string() }),
  z.object({ notice }),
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
