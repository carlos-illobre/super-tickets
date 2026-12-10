// El detalle de un producto (06 · pantalla 2, R5): su nombre, su unidad, su código y su comercio; la
// evolución del precio en los últimos 12 meses, con las cuentas de src/shared/analysis (el mismo precio
// del mes que la inflación personal, R5.2), y sus compras, la más nueva arriba, con la cadena impresa
// en su ticket (05 · R1.7). Lo marcado sin compras ya no existe.
import { priceHistory, twelveMonths } from '@super-tickets/shared/analysis';
import type { Product, ProductDetail } from '@super-tickets/shared/contracts/products';
import { type LocalDate, monthOf } from '@super-tickets/shared/time';
import { chainOf, type StoreSummary } from '../stores/index.ts';
import { internalCodesOf, type ProductRecord, shownById } from './data.ts';
import type { ListDeps } from './list.ts';

// Su código: el de barras, los internos (uno por cada producto que se le unió) o ninguno.
export async function productOf(
  deps: ListDeps,
  record: ProductRecord,
  storeNames?: Map<string, StoreSummary>,
): Promise<Product> {
  const codes = record.barcode === null ? await internalCodesOf(deps.db, record.id) : [];
  const stores =
    storeNames ??
    (record.store_id === null ? new Map() : await deps.stores.summaries([record.store_id]));
  return {
    id: record.id,
    name: record.name,
    unit: record.unit as Product['unit'],
    code: record.barcode ?? (codes.length === 0 ? null : codes.join(' · ')),
    codeKind: record.barcode !== null ? 'barcode' : codes.length > 0 ? 'internal-code' : null,
    storeName: record.store_id === null ? null : (stores.get(record.store_id) as StoreSummary).name,
    version: record.version,
  };
}

export async function productDetail(
  deps: ListDeps,
  id: string,
  today: LocalDate,
): Promise<ProductDetail | undefined> {
  const [record] = await shownById(deps.db, [id]);
  if (record === undefined) return undefined;
  const items = await deps.facts.itemsOfProduct(id);
  const storeIds = new Set([...items.map((item) => item.storeId), record.store_id ?? []].flat());
  const stores = await deps.stores.summaries([...storeIds]);
  const history = priceHistory(
    items.map((item) => ({ ...item, productId: id, month: monthOf(item.date) })),
    twelveMonths(today),
  );
  return {
    today,
    product: await productOf(deps, record, stores),
    ...history,
    purchases: items.map((item) => ({
      purchaseId: item.purchaseId,
      date: item.date,
      time: item.time,
      store: chainOf(stores.get(item.storeId) as StoreSummary, item.tradeName),
      quantityMilli: item.quantityMilli,
      unitPriceCents: item.unitPriceCents,
      discounts: item.discounts,
    })),
  };
}
