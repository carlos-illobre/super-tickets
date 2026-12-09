// La forma de lo que devuelve /api/home (diseño de app): lo que pinta Inicio de una vez. Lo valida la
// aplicación al leer la respuesta.
import * as z from 'zod/mini';

export const homeResponse = z.object({
  // Hoy en la hora de Argentina (`YYYY-MM-DD`).
  today: z.string(),
  // El gasto del mes en curso y el del mes pasado a esta altura (07 · R1.1, R1.3); sin compras, nada.
  monthlySpending: z.nullable(
    z.object({
      spentCents: z.number(),
      lastMonthSoFarCents: z.number(),
      changePercent: z.nullable(z.number()),
    }),
  ),
  hasPurchases: z.boolean(),
  // La dirección para reenviar tickets por mail (08 · R5.1), si está configurada.
  receiptsAddress: z.nullable(z.string()),
  pending: z.object({ receipts: z.number(), notices: z.number() }),
});
export type HomeResponse = z.infer<typeof homeResponse>;
