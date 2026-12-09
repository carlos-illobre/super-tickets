// La forma de lo que entra y sale por /api/receipt-upload (diseño de receipt-upload): reservar un
// ticket, mandar sus partes y los tickets en curso. Lo validan el servidor al recibir y la aplicación
// al leer la respuesta.
import * as z from 'zod/mini';
import { maxQrTextLength } from '../fiscal-qr/index.ts';
import { missingFields, reviewReasonCodes } from '../receipt/review.ts';
import { limitedCents, limitedDiscount, limitedQuantity, limitedText } from './index.ts';
import { chain } from './purchases.ts';
import { flagReason, readingSteps } from './receipt-reader.ts';

// Hasta 20 fotos por ticket, de hasta 2 MB cada una (03 · R1.3).
export const maxParts = 20;
export const maxPartBytes = 2 * 1024 * 1024;

export const reserveBody = z.object({
  partCount: z.int().check(z.minimum(1), z.maximum(maxParts)),
  // El texto del QR fiscal tal como se leyó en el celular; el servidor lo vuelve a interpretar.
  qrText: z.nullable(z.string().check(z.maxLength(maxQrTextLength))),
});
// `duplicateOf`: la compra guardada de la que es repetido, si lo dijo el QR (R5.2).
export const reserveResponse = z.object({ id: z.string(), duplicateOf: z.nullable(z.string()) });

export { noContent } from './index.ts';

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
  // Un PDF de un mail de más de 20 páginas (R3.7) o de más de 20 MB: no se lee.
  'too-long',
  'too-large',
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
  // Uno que no se pudo leer del que se leyó algo: ofrece «Completar a mano» (02 · R5.1).
  canComplete: z.boolean(),
  // Uno repetido (R5): la compra guardada, como la dice su tarjeta.
  duplicate: z.nullable(
    z.object({
      purchaseId: z.string(),
      store: z.string(),
      date: z.string(),
      totalCents: z.number(),
    }),
  ),
});
export type PendingReceipt = z.infer<typeof pendingReceipt>;

// Un aviso sin ver (R2.3, R2.6): el de un ticket que se guardó solo, con lo que dice
// «Guardada: Diarco Barrio · 06/12 · $ 77.082,15 · 5 productos · Las cuentas cierran».
export const savedNotice = z.object({
  id: z.string(),
  kind: z.literal('saved'),
  purchaseId: z.string(),
  summary: z.object({
    storeName: z.string(),
    // La cadena, con su logo o su inicial al lado del nombre (05 · R1.6).
    chain,
    // `YYYY-MM-DD`
    date: z.string(),
    totalCents: z.number(),
    productCount: z.number(),
    notBalancedByCents: z.nullable(z.number()),
  }),
});
export type SavedNotice = z.infer<typeof savedNotice>;

// Y el de un ticket por mail que quedó para revisar, no se pudo leer o es repetido: llegó con la
// aplicación cerrada (R3.4) y se cuenta en el aviso de varios («Se guardaron 2 tickets · 1 para
// revisar»).
export const mailNoticeKinds = ['to-review', 'failed', 'duplicate'] as const;
export const notice = z.union([
  savedNotice,
  z.object({ id: z.string(), kind: z.enum(mailNoticeKinds) }),
]);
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

// Lo corregido en la revisión (R4.3, R4.5): la compra leída, con los topes de una compra para que un
// borrador no crezca sin límite (diseño de receipt-upload, «Seguridad»).
const text = limitedText;
const cents = limitedCents;
const draftDiscount = limitedDiscount;
const draftLine = z.object({
  description: text(),
  code: text(),
  codeKind: z.nullable(z.enum(['barcode', 'internal'])),
  quantityMilli: limitedQuantity,
  unit: z.enum(['unit', 'kg']),
  unitPriceCents: cents,
  amountCents: cents,
  discounts: z.array(draftDiscount).check(z.maxLength(50)),
  cleanName: text(),
});
export const reviewDraft = z.object({
  store: z.object({ tradeName: text(), taxId: text(13) }),
  // El comercio elegido de la lista (05 · R1.4); sin él, se busca o se crea por CUIT o por nombre.
  storeId: z.optional(z.nullable(z.string().check(z.maxLength(64)))),
  branch: z.object({ number: text(), address: text() }),
  date: z.nullable(z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/))),
  time: z.nullable(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
  receiptNumber: text(),
  lines: z.array(draftLine).check(z.maxLength(300)),
  footerDiscounts: z.array(draftDiscount).check(z.maxLength(50)),
  subtotalCents: cents,
  totalCents: cents,
  unitCount: z.nullable(z.int().check(z.minimum(0), z.maximum(100_000))),
  flags: z
    .array(z.object({ field: z.string().check(z.maxLength(64)), reason: flagReason }))
    .check(z.maxLength(2000)),
});
export type ReviewDraft = z.infer<typeof reviewDraft>;
// Un borrador de 300 renglones entra de sobra.
export const maxDraftBytes = 256 * 1024;

// GET /receipts/:id: el ticket para revisar, con la tolerancia vigente para controlarlo en el
// celular (R4.2, R4.3).
export const reviewResponse = z.object({
  id: z.string(),
  source: z.enum(['camera', 'mail']),
  partCount: z.number(),
  version: z.number(),
  draft: reviewDraft,
  toleranceCents: z.number(),
});
export type ReviewResponse = z.infer<typeof reviewResponse>;

// PUT /receipts/:id/draft: lo corregido, sobre la versión que se tenía.
export const draftBody = z.object({ draft: reviewDraft, version: z.int() });
export const draftResponse = z.object({ version: z.number() });

// POST /receipts/:id/save: guardar desde la revisión (R4.4), sobre la versión que se ve; vuelve el
// aviso «Guardada…» (R2.3). Si falta algo, `422 missing` dice qué.
export const saveBody = z.object({ version: z.int() });
export const saveResponse = z.object({ purchaseId: z.string(), notice: savedNotice });
export const missingError = z.object({
  error: z.literal('missing'),
  missing: z.array(z.enum(missingFields)),
});

export type ReceiptUploadErrorCode =
  | 'not-found'
  | 'not-to-review'
  | 'stale'
  | 'missing'
  | 'duplicate'
  | 'not-sending'
  | 'not-a-photo'
  | 'unreadable'
  | 'too-large'
  | 'reading'
  | 'not-retryable'
  | 'not-failed'
  | 'nothing-read'
  | 'not-duplicate';

// GET /receipts/:id/duplicate: la compra guardada y el ticket nuevo lado a lado (R5.3, pantalla 4).
// Del ticket nuevo que reconoció el QR antes de leerlo (`read: false`) se sabe lo que trae el QR.
const duplicateSide = z.object({
  store: z.nullable(z.string()),
  branch: z.nullable(z.string()),
  date: z.nullable(z.string()),
  time: z.nullable(z.string()),
  receiptNumber: z.nullable(z.string()),
  totalCents: z.nullable(z.number()),
});
export const duplicateResponse = z.object({
  id: z.string(),
  read: z.boolean(),
  // Nulo si la compra guardada ya no está.
  previous: z.nullable(
    z.extend(duplicateSide, {
      purchaseId: z.string(),
      // Su cadena, con su logo o su inicial (05 · R1.6).
      chain,
      date: z.string(),
      totalCents: z.number(),
      productCount: z.number(),
    }),
  ),
  next: duplicateSide,
});
export type DuplicateResponse = z.infer<typeof duplicateResponse>;
