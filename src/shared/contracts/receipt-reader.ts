// Lo que devuelve un lector y lo que arma el módulo con eso (ADR-009). La transcripción es lo que
// imprime el ticket, en texto y tal cual, con `null` en lo que no se leyó (02 · R1.3); la compra
// leída son esos datos ya convertidos (centavos, milésimas, fechas), con lo marcado. Los topes
// (textos de 200 caracteres, 300 renglones, 50 descuentos) son los de una compra: lo que no los
// cumple es una lectura fallida.
import * as z from 'zod/mini';

const text = z.nullable(z.string().check(z.maxLength(200)));
const maxLines = 300;
const maxDiscounts = 50;

const transcriptDiscount = z.strictObject({ name: text, amount: text });

// El orden de las claves es el del ticket: el lector con IA tilda los pasos a medida que aparecen
// `lines` y `footerDiscounts` (ADR-010). `notAReceipt` va primero: es lo primero que se decide.
export const transcript = z.strictObject({
  notAReceipt: z.boolean(),
  store: z.strictObject({ tradeName: text, taxId: text }),
  branch: z.strictObject({ number: text, address: text }),
  date: text,
  time: text,
  receiptNumber: text,
  lines: z
    .array(
      z.strictObject({
        description: text,
        code: text,
        quantity: text,
        byWeight: z.boolean(),
        unitPrice: text,
        amount: text,
        discounts: z.array(transcriptDiscount).check(z.maxLength(maxDiscounts)),
        cleanName: text,
      }),
    )
    .check(z.maxLength(maxLines)),
  footerDiscounts: z.array(transcriptDiscount).check(z.maxLength(maxDiscounts)),
  subtotal: text,
  total: text,
  unitCount: text,
});
export type Transcript = z.infer<typeof transcript>;

// Por qué un dato quedó marcado (ADR-009).
export const flagReason = z.enum([
  'unread',
  'line-mismatch',
  'unit-count',
  'footer-discount',
  'per-qr',
  'doubtful-date',
  'missing',
  'not-balanced',
  // Sin CUIT y sin un comercio sin CUIT de ese nombre: se elige el comercio (05 · R1.4).
  'no-tax-id',
]);
export type FlagReason = z.infer<typeof flagReason>;

// El lugar del dato, como camino de la compra leída: «total», «lines.2.unitPriceCents».
export const flag = z.object({ field: z.string(), reason: flagReason });
export type Flag = z.infer<typeof flag>;

const cents = z.nullable(z.number());
const discount = z.object({ name: z.nullable(z.string()), amountCents: cents });

export const readLine = z.object({
  description: z.nullable(z.string()),
  code: z.nullable(z.string()),
  codeKind: z.nullable(z.enum(['barcode', 'internal'])),
  quantityMilli: z.nullable(z.number()),
  unit: z.enum(['unit', 'kg']),
  unitPriceCents: cents,
  amountCents: cents,
  discounts: z.array(discount),
  cleanName: z.nullable(z.string()),
});
export type ReadLine = z.infer<typeof readLine>;

export const readPurchase = z.object({
  store: z.object({ tradeName: z.nullable(z.string()), taxId: z.nullable(z.string()) }),
  branch: z.object({ number: z.nullable(z.string()), address: z.nullable(z.string()) }),
  // `YYYY-MM-DD` y `HH:mm`, la fecha y la hora que imprime el ticket.
  date: z.nullable(z.string()),
  time: z.nullable(z.string()),
  receiptNumber: z.nullable(z.string()),
  lines: z.array(readLine),
  footerDiscounts: z.array(discount),
  subtotalCents: cents,
  totalCents: cents,
  unitCount: z.nullable(z.number()),
  flags: z.array(flag),
});
export type ReadPurchase = z.infer<typeof readPurchase>;

// Los pasos de la lectura, en orden (02 · R1.6; 03 · R2.9).
export const readingSteps = ['store-and-date', 'lines-and-discounts', 'total-check'] as const;
export type ReadingStep = (typeof readingSteps)[number];
