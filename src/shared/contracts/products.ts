// La forma de lo que entra y sale por /api/products (diseño de products): la lista y el buscador
// (06 · R4), el detalle con la evolución del precio (R5), cambiar el nombre (R2.1) y unir dos
// productos (R3). Lo valida la aplicación al leer la respuesta y el servidor al recibir un cambio.
import * as z from 'zod/mini';
import { chain } from './purchases.ts';

const unit = z.enum(['unit', 'kg']);

// Un producto en la lista (R4.3): su comercio, o nulo si tiene código de barras y se compró en más
// de uno («varios comercios»); el último precio unitario antes de los descuentos y cuántas veces se
// compró. `searchText` es lo que encuentra la búsqueda (el nombre, las descripciones y los códigos,
// normalizados): con él se busca sin conexión en lo último visto y entre los candidatos para unir.
export const productRow = z.object({
  id: z.string(),
  name: z.string(),
  unit,
  storeName: z.nullable(z.string()),
  lastUnitPriceCents: z.nullable(z.number()),
  purchaseCount: z.number(),
  searchText: z.string(),
});
export type ProductRow = z.infer<typeof productRow>;

// GET /?q=texto: hasta 50, del comprado más recientemente al más viejo (R4.2).
export const productList = z.object({ products: z.array(productRow) });
export type ProductList = z.infer<typeof productList>;

// Lo que se busca: hasta 100 letras.
export const maxQueryLength = 100;

// Un mes de la evolución del precio (R5.2, R5.3): el precio del mes en centavos por unidad o por
// kilo, sin redondear, y cuánto cambió contra el mes anterior en que se compró.
export const priceMonth = z.object({
  month: z.string(),
  priceCents: z.number(),
  changePercent: z.nullable(z.number()),
});
export type PriceMonth = z.infer<typeof priceMonth>;

// Una compra del producto (R5.4): la cadena impresa en su ticket, la cantidad, el precio unitario
// antes de los descuentos y los descuentos del ítem.
export const productPurchase = z.object({
  purchaseId: z.string(),
  date: z.string(),
  time: z.nullable(z.string()),
  store: chain,
  quantityMilli: z.nullable(z.number()),
  unitPriceCents: z.nullable(z.number()),
  discounts: z.array(z.object({ name: z.nullable(z.string()), amountCents: z.number() })),
});
export type ProductPurchase = z.infer<typeof productPurchase>;

// El producto: su nombre, su unidad, su código (de barras, interno o ninguno) y, sin código de
// barras, su comercio (06 · pantalla 2).
export const product = z.object({
  id: z.string(),
  name: z.string(),
  unit,
  code: z.nullable(z.string()),
  codeKind: z.nullable(z.enum(['barcode', 'internal-code'])),
  storeName: z.nullable(z.string()),
  version: z.number(),
});
export type Product = z.infer<typeof product>;

// GET /:id: el producto, los meses de los últimos 12 en que se compró, del más viejo al más nuevo,
// el cambio del último contra el anterior en que se compró y contra el primero (R5.3), y sus
// compras, la más nueva arriba (R5.4).
export const productDetail = z.object({
  today: z.string(),
  product,
  months: z.array(priceMonth),
  lastChange: z.nullable(z.object({ against: z.string(), percent: z.number() })),
  yearChangePercent: z.nullable(z.number()),
  purchases: z.array(productPurchase),
});
export type ProductDetail = z.infer<typeof productDetail>;

// PATCH /:id: el nombre nuevo, con la versión que se vio (R2.1). Devuelve el producto como quedó y
// el cambio inverso, listo para mandar con «Deshacer».
export const maxNameLength = 120;
export const renameBody = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(maxNameLength)),
  version: z.int(),
});
export type RenameBody = z.infer<typeof renameBody>;
export const renameResult = z.object({ product, undo: renameBody });
export type RenameResult = z.infer<typeof renameResult>;

// GET /:id/merge-candidates: los productos del mismo comercio sin código de barras (R3.1), con la
// forma de la lista.
export const mergeCandidates = productList;

// POST /merge: las compras de `removeId` pasan a `keepId`, que queda con su nombre (R3.4).
export const mergeBody = z.object({ keepId: z.uuid(), removeId: z.uuid() });
export type MergeBody = z.infer<typeof mergeBody>;
export const mergeResult = z.object({ product });
export type MergeResult = z.infer<typeof mergeResult>;
