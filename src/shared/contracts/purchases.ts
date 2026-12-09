// La forma de lo que entra y sale por /api/purchases (diseño de purchases): la lista del mes, el
// detalle de una compra (04 · R2, R3.1) y sus correcciones. Lo valida la aplicación al leer la respuesta.
import * as z from 'zod/mini';
import { limitedCents, limitedDiscount, limitedQuantity, limitedText } from './index.ts';

const discount = z.object({ name: z.nullable(z.string()), amountCents: z.number() });

// La cadena impresa en el ticket (05 · R1.7), con su logo si es Carrefour, Disco o Diarco, y si no su
// inicial, en uno de los 8 colores (R1.6).
export const logos = ['carrefour', 'disco', 'diarco'] as const;
export const chain = z.object({
  name: z.string(),
  logo: z.nullable(z.enum(logos)),
  initial: z.string(),
  color: z.number(),
});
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
  // El comercio, para tildarlo en la lista al cambiarlo (R4.3).
  storeId: z.string(),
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

// Corregir una compra (R4.1; diseño de purchases, «API»): un cambio por vez, con los topes de una
// compra. Lo que hace falta y llega vacío (la fecha, el total, un importe) se rechaza con `required`
// (R4.7). Los que llevan identificadores son los de «Deshacer»: los arma el servidor.
const text = limitedText;
const cents = limitedCents;
const id = z.uuid();
const index = z.int().check(z.minimum(0), z.maximum(299));
// Un día que existe: el 31/02 no.
const isRealDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).getUTCDate() === Number(date.slice(8, 10));
const changeDiscount = limitedDiscount;
export const changeLine = z.object({
  description: text(),
  code: text(),
  quantityMilli: limitedQuantity,
  unit: z.enum(['unit', 'kg']),
  unitPriceCents: cents,
  amountCents: cents,
  discounts: z.array(changeDiscount).check(z.maxLength(50)),
});
export type ChangeLine = z.infer<typeof changeLine>;

export const purchaseChange = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('date'),
    value: z.nullable(z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/), z.refine(isRealDate))),
  }),
  z.object({
    kind: z.literal('time'),
    value: z.nullable(z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/))),
  }),
  z.object({ kind: z.literal('receiptNumber'), value: text() }),
  z.object({ kind: z.literal('total'), value: cents }),
  z.object({ kind: z.literal('branch'), number: text(), address: text() }),
  z.object({ kind: z.literal('restoreBranch'), branchId: z.nullable(id) }),
  z.object({ kind: z.literal('store'), storeId: id }),
  z.object({
    kind: z.literal('restoreStore'),
    storeId: id,
    branchId: z.nullable(id),
    tradeName: text(),
    productIds: z.array(id).check(z.maxLength(300)),
  }),
  z.object({ kind: z.literal('item'), index, line: changeLine, productId: z.optional(id) }),
  z.object({
    kind: z.literal('addItem'),
    line: changeLine,
    index: z.optional(index),
    productId: z.optional(id),
    mergedLineCount: z.optional(z.int().check(z.minimum(1), z.maximum(300))),
  }),
  z.object({ kind: z.literal('removeItem'), index }),
  z.object({ kind: z.literal('purchaseDiscount'), index, discount: changeDiscount }),
  z.object({
    kind: z.literal('addPurchaseDiscount'),
    discount: changeDiscount,
    index: z.optional(index),
  }),
  z.object({ kind: z.literal('removePurchaseDiscount'), index }),
]);
export type PurchaseChange = z.infer<typeof purchaseChange>;

// PATCH /:id: la versión que se vio, para no pisar un cambio con otro viejo.
export const changeBody = z.object({ version: z.int(), change: purchaseChange });
// Borrar (04 · R5) con la versión que se vio.
export const deleteBody = z.object({ version: z.int() });
export type ChangeBody = z.infer<typeof changeBody>;

// Lo que devuelve: la compra como quedó y el cambio inverso, listo para mandar con «Deshacer».
export const changeResult = z.object({ purchase: purchaseDetail, undo: purchaseChange });
export type ChangeResult = z.infer<typeof changeResult>;
