// La forma de lo que entra y sale por /api/purchases (diseño de purchases): la lista del mes, el
// detalle de una compra (04 · R2, R3.1) y sus correcciones. Lo valida la aplicación al leer la respuesta.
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

// Una compra en la lista del mes (R2.1).
export const purchaseRow = z.object({
  id: z.string(),
  store: chain,
  branch: z.nullable(z.string()),
  date: z.string(),
  time: z.nullable(z.string()),
  totalCents: z.number(),
  notBalancedByCents: z.nullable(z.number()),
});
export type PurchaseRow = z.infer<typeof purchaseRow>;

// GET /?month=YYYY-MM: las compras del mes, la más nueva arriba, con cuántas son y el gasto del mes
// (R2.2). `firstMonth`: el mes de la primera compra, o nada si no hay ninguna (R2.3; 04 · pantalla 1).
export const purchasesMonth = z.object({
  today: z.string(),
  month: z.string(),
  isCurrent: z.boolean(),
  firstMonth: z.nullable(z.string()),
  count: z.number(),
  totalCents: z.number(),
  purchases: z.array(purchaseRow),
});
export type PurchasesMonth = z.infer<typeof purchasesMonth>;
