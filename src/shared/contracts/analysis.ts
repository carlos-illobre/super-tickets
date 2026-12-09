// La forma de lo que sale por /api/analysis (diseño de analysis): Gastos (07 · pantalla 1) y de dónde
// sale la inflación (pantalla 2). Los porcentajes van enteros, sin redondear. Lo valida la aplicación
// al leer la respuesta.
import * as z from 'zod/mini';

// La inflación personal de un mes (R2.3, R2.4): sin mes anterior con compras, `hasPrevious` es falso;
// sin productos para comparar, `percent` es nulo (R2.5).
export const inflationMonth = z.object({
  month: z.string(),
  isCurrent: z.boolean(),
  hasPrevious: z.boolean(),
  percent: z.nullable(z.number()),
  coveragePercent: z.nullable(z.number()),
});
export type InflationMonth = z.infer<typeof inflationMonth>;

// La acumulada de los últimos 12 meses (R2.6).
export const accumulatedInflation = z.object({
  percent: z.nullable(z.number()),
  monthsWithNumber: z.number(),
});

// GET /spending: sin compras, `firstMonth` es nulo y lo demás viene vacío.
export const spendingResponse = z.object({
  today: z.string(),
  firstMonth: z.nullable(z.string()),
  // Hasta 12, desde la primera compra, el en curso al final (R1.2).
  months: z.array(
    z.object({
      month: z.string(),
      spentCents: z.number(),
      purchaseCount: z.number(),
      isCurrent: z.boolean(),
    }),
  ),
  soFar: z.object({
    spentCents: z.number(),
    lastMonthSoFarCents: z.number(),
    changePercent: z.nullable(z.number()),
  }),
  // El mes en curso y el anterior (pantalla 1).
  inflation: z.array(inflationMonth),
  accumulated: accumulatedInflation,
});
export type SpendingResponse = z.infer<typeof spendingResponse>;

// GET /inflation/:month (pantalla 2, R2.8): la inflación del mes y los productos que entraron, primero
// el que más aportó, con su precio en los dos meses (por unidad o por kilo, antes de los descuentos).
export const inflationSource = z.object({
  ...inflationMonth.shape,
  today: z.string(),
  firstMonth: z.nullable(z.string()),
  products: z.array(
    z.object({
      productId: z.string(),
      name: z.string(),
      previousPriceCents: z.number(),
      priceCents: z.number(),
      changePercent: z.number(),
      contribution: z.number(),
    }),
  ),
});
export type InflationSource = z.infer<typeof inflationSource>;

// GET /inflation (R2.6, R2.8): la acumulada y los 12 meses que la forman, el en curso al final.
export const accumulatedSource = z.object({
  ...accumulatedInflation.shape,
  months: z.array(inflationMonth),
});
export type AccumulatedSource = z.infer<typeof accumulatedSource>;
