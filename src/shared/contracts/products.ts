// La forma de lo que sale por /api/products (diseño de products): la lista y el buscador (06 · R4).
// Lo valida la aplicación al leer la respuesta.
import * as z from 'zod/mini';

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
