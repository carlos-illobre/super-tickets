// La forma de lo que sale por /api/settings (diseño de settings): todo lo que pinta Configuración,
// la tolerancia y lo que cuesta leer tickets (08 · R2, R3). Lo valida la aplicación al leer la
// respuesta.
import * as z from 'zod/mini';
import { servicesView } from './services.ts';
import { trustedDevicesResponse } from './sign-in.ts';

// La tolerancia (08 · R2.1): un monto entero en pesos, de $ 0 a $ 100.000, que arranca en $ 100. Se
// guarda en centavos.
export const startingToleranceCents = 10_000;
export const maxTolerancePesos = 100_000;

// PUT /tolerance: el valor nuevo, en centavos de pesos enteros, y la versión que se cambia.
export const toleranceBody = z.object({
  balanceToleranceCents: z
    .int()
    .check(z.minimum(0), z.maximum(maxTolerancePesos * 100), z.multipleOf(100)),
  version: z.int(),
});
export const toleranceResponse = z.object({
  balanceToleranceCents: z.number(),
  undo: z.object({ balanceToleranceCents: z.number(), version: z.number() }),
});
export type ToleranceResponse = z.infer<typeof toleranceResponse>;

// Un mes, `YYYY-MM`.
export const monthText = z.string().check(z.regex(/^\d{4}-(0[1-9]|1[0-2])$/));

// Cómo terminó una lectura (02 · R1.5; 08 · R3.2).
export const readingEnding = z.enum([
  'pending-review',
  'saved',
  'failed',
  'discarded',
  'purchase-deleted',
]);
export type ReadingEnding = z.infer<typeof readingEnding>;

export const readingRow = z.object({
  id: z.string(),
  startedAt: z.string(),
  reader: z.enum(['ai', 'ocr']),
  imageCount: z.number(),
  durationMs: z.number(),
  // En millonésimas de dólar (ADR-004).
  costMicroUsd: z.number(),
  ending: readingEnding,
  purchaseId: z.nullable(z.string()),
  // La compra que guardó, para mostrarla y abrirla (R3.3): su cadena y su total.
  purchase: z.nullable(z.object({ storeName: z.string(), totalCents: z.number() })),
});
export type ReadingRow = z.infer<typeof readingRow>;
// Lo que registra receipt-reader de cada lectura; la compra la suma settings.
export type Reading = Omit<ReadingRow, 'purchase'>;

// Los meses con lecturas y su gasto, del más viejo al más nuevo, y las lecturas del mes pedido, la
// más nueva arriba.
export const readingCostsResponse = z.object({
  months: z.array(z.object({ month: z.string(), totalMicroUsd: z.number() })),
  readings: z.array(readingRow),
});
export type ReadingCostsResponse = z.infer<typeof readingCostsResponse>;

// GET /: todo lo que pinta Configuración, de una vez (08 · pantalla 1). La tolerancia con su versión,
// para cambiarla; la dirección de los tickets por mail, o nula si el servidor no tiene buzón; el
// gasto y la cantidad de lecturas del mes en curso; los celulares con la huella; los servicios (R7).
export const settingsResponse = z.object({
  balanceToleranceCents: z.number(),
  toleranceVersion: z.number(),
  receiptsAddress: z.nullable(z.string()),
  readingCostThisMonthMicroUsd: z.number(),
  readingCountThisMonth: z.number(),
  devices: trustedDevicesResponse,
  services: servicesView,
});
export type SettingsResponse = z.infer<typeof settingsResponse>;
