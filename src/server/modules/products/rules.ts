// Lo que decide el módulo de los productos, sin tecnología: qué reconoce a un producto (06 · R1.1–R1.3),
// con qué nombre nace y cómo cambia (R2.1), qué se puede unir (R3), qué encuentra la búsqueda (R4.1)
// y en qué orden va la lista (R4.2).
import { classifyCode } from '@super-tickets/shared/barcode';
import { normalizeText } from '@super-tickets/shared/text';

// Un ítem de la compra que se va a guardar, con lo que hace falta para su producto.
export type ProductInput = {
  code: string | null;
  description: string | null;
  cleanName: string | null;
  unit: 'unit' | 'kg';
};

export type ProductKey =
  | { kind: 'barcode'; key: string }
  | { kind: 'internal-code' | 'description'; key: string };

// El código de barras en cualquier comercio; sin él, el código interno o la descripción normalizada
// dentro del comercio. Sin nada, no hay con qué reconocerlo: nace un producto nuevo.
export function productKey(item: ProductInput): ProductKey | null {
  if (item.code !== null) {
    const code = classifyCode(item.code);
    return { kind: code.kind === 'barcode' ? 'barcode' : 'internal-code', key: code.code };
  }
  if (item.description !== null)
    return { kind: 'description', key: normalizeText(item.description) };
  return null;
}

export const keyText = (key: ProductKey) => `${key.kind}:${key.key}`;

export const newProductName = (item: ProductInput) =>
  item.cleanName ?? item.description ?? 'Sin descripción';

// Lo que encuentra la búsqueda (R4.1): el nombre, la descripción y el código, normalizados.
export const searchText = (item: ProductInput) =>
  normalizeText([newProductName(item), item.description ?? '', item.code ?? ''].join(' '));

// Las palabras que se buscan, normalizadas: cada una tiene que ser el comienzo de alguna palabra de lo
// que encuentra la búsqueda, en cualquier orden (R4.1).
export const searchWords = (query: string) => normalizeText(query).split(' ').filter(Boolean);

// Hasta cuántos productos trae la lista (diseño de products, «API»).
export const maxListed = 50;

// Del comprado más recientemente al más viejo (R4.2); los de la misma compra, por nombre.
export const byNewest = <T extends { lastBought: string; name: string }>(a: T, b: T) =>
  b.lastBought.localeCompare(a.lastBought) || a.name.localeCompare(b.name);

// Lo que quedó sin compras se borra pasado un minuto: así «Deshacer» lo recupera (R1.7).
export const orphanLifeMs = 60_000;

// Lo que encuentra la búsqueda después de un cambio: lo de antes más lo nuevo (el nombre que le puso
// Carlos, R2.1, o lo del producto que se unió, R3.4), cada palabra una vez.
export const withSearchText = (previous: string, added: string) =>
  [...new Set(normalizeText(`${previous} ${added}`).split(' '))].join(' ');

// Un producto como lo ve unir: su código de barras y su comercio.
export type Mergeable = { id: string; barcode: string | null; storeId: string | null };

// R3.1–R3.3: dos productos distintos del mismo comercio, sin código de barras.
export const canMerge = (keep: Mergeable, remove: Mergeable) =>
  keep.id !== remove.id &&
  keep.barcode === null &&
  remove.barcode === null &&
  keep.storeId === remove.storeId;
