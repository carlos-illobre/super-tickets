// La forma de lo que sale por /api/purchases (diseño de purchases): por ahora, el detalle de una
// compra para mirarlo (04 · R3.1). Lo valida la aplicación al leer la respuesta.
import * as z from 'zod/mini';

const discount = z.object({ name: z.nullable(z.string()), amountCents: z.number() });

// La cadena impresa en el ticket (05 · R1.7), con su inicial y uno de los 8 colores (R1.6).
export const chain = z.object({ name: z.string(), initial: z.string(), color: z.number() });
export type Chain = z.infer<typeof chain>;

export const purchaseItem = z.object({
  productId: z.string(),
  productName: z.string(),
  description: z.nullable(z.string()),
  code: z.nullable(z.string()),
  quantityMilli: z.nullable(z.number()),
  unit: z.enum(['unit', 'kg']),
  unitPriceCents: z.nullable(z.number()),
  amountCents: z.number(),
  discounts: z.array(discount),
  paidCents: z.number(),
  // Cantidad por precio no da el importe (02 · R3.4), con la tolerancia del renglón juntado.
  flagged: z.boolean(),
});
export type PurchaseItem = z.infer<typeof purchaseItem>;

// GET /:id
export const purchaseDetail = z.object({
  id: z.string(),
  store: chain,
  branch: z.nullable(z.string()),
  // `YYYY-MM-DD` y `HH:mm`.
  date: z.string(),
  time: z.nullable(z.string()),
  receiptNumber: z.nullable(z.string()),
  items: z.array(purchaseItem),
  purchaseDiscounts: z.array(discount),
  linesTotalCents: z.number(),
  savingsCents: z.number(),
  totalCents: z.number(),
  // «no cierra por $ X», con la tolerancia vigente (R1.4); nulo si cierra.
  notBalancedByCents: z.nullable(z.number()),
  copyCount: z.number(),
  version: z.number(),
});
export type PurchaseDetail = z.infer<typeof purchaseDetail>;
