// Cómo se ve la lista de productos (06 · R4.3; maqueta 3), sin tecnología: cada uno con su comercio
// (o «varios comercios») y cuántas veces se compró, y su último precio por unidad o por kilo. Y la
// búsqueda en lo último visto, sin conexión: las mismas palabras empezadas que busca el servidor
// (R4.1). Y lo que se ve al unir con otro (R3).
import type { Product, ProductRow } from '@super-tickets/shared/contracts/products';
import { formatMoney } from '@super-tickets/shared/format';
import { normalizeText } from '@super-tickets/shared/text';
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

export type MergeView = {
  intro: string;
  searchPlaceholder: string;
  rows: ProductRowView[];
  empty: string | null;
  asking: { question: string; detail: string } | null;
};

// Unir con otro (R3): los que encuentra lo buscado y, con uno elegido, la confirmación (R3.4).
export function mergeView(
  kept: Product,
  candidates: ProductRow[],
  query: string,
  chosen: string | null,
): MergeView {
  const store = kept.storeName as string;
  const wanted = query.trim();
  const found = candidates.filter((row) => matches(row, wanted));
  const removed = candidates.find((row) => row.id === chosen);
  const none = wanted === '' ? texts.mergeNone(store) : texts.noResults(wanted);
  return {
    intro: texts.mergeIntro(store, kept.name),
    searchPlaceholder: texts.mergeSearch(store),
    rows: found.map(productRowView),
    empty: found.length > 0 ? null : none,
    asking: removed
      ? { question: texts.mergeQuestion, detail: texts.mergeDetail(removed.name, kept.name) }
      : null,
  };
}
