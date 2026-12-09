// Cómo se ve la lista de productos (06 · R4.3; maqueta 3), sin tecnología: cada uno con su comercio
// (o «varios comercios») y cuántas veces se compró, y su último precio por unidad o por kilo. Y la
// búsqueda en lo último visto, sin conexión: las mismas palabras empezadas que busca el servidor
// (R4.1).
import type { ProductRow } from '@supermercado/shared/contracts/products';
import { formatMoney } from '@supermercado/shared/format';
import { normalizeText } from '@supermercado/shared/text';
import { texts } from './texts.ts';

export type ProductRowView = {
  id: string;
  name: string;
  // «Diarco Barrio · 3 veces».
  detail: string;
  // «$ 2.597,87» y «por un.».
  price: string;
  per: string;
};

export const productRowView = (row: ProductRow): ProductRowView => ({
  id: row.id,
  name: row.name,
  detail: `${row.storeName ?? texts.severalStores} · ${texts.times(row.purchaseCount)}`,
  price: row.lastUnitPriceCents === null ? texts.noPrice : formatMoney(row.lastUnitPriceCents),
  per: texts.per[row.unit],
});

// Cada palabra buscada es el comienzo de alguna palabra de lo que encuentra la búsqueda.
export function matches(row: ProductRow, query: string) {
  const words = row.searchText.split(' ');
  return normalizeText(query)
    .split(' ')
    .every((wanted) => words.some((word) => word.startsWith(wanted)));
}
