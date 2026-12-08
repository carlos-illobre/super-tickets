# products (06 · Productos)

Qué es el mismo producto, su nombre y su unidad, unir dos productos y la evolución de su precio.

## Tablas (esquema `products`)

| Tabla | Columnas |
|---|---|
| `products` | `id`, `barcode` (13 dígitos, único, nulo), `store_id` (nulo si tiene código de barras; obligatorio si no, R1.2), `name`, `unit` (`unit` \| `kg`), `search_text` (nombre, descripciones y códigos normalizados, con índice `pg_trgm`), `orphaned_at`, `version` |
| `product_keys` | `product_id`, `store_id`, `kind` (`internal-code` \| `description`), `key` (normalizado): lo que reconoce un producto sin código de barras, también de los unidos (R3.4). Único por `(store_id, kind, key)` |

## La fachada (`index.ts`)

- `resolveMany(items, storeId, tx)`: para cada ítem, por código de barras (R1.1, 12 → 13 dígitos), por
  código interno del comercio (R1.2) o por descripción normalizada del comercio (R1.3); si no hay,
  crea el producto con el nombre limpio y la unidad (R1.4, R2.1, R2.2). En lote.
- `summaries(ids)`: nombre y unidad para el detalle de la compra.
- Escucha `purchase-changed` y `purchase-deleted`: marca lo que quedó sin compras; una tarea lo borra
  al minuto (R1.7) con sus claves.

## API (`/api/products/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /?q=texto` | — | hasta 50 `[{ id, name, store \| 'several', lastUnitPriceCents, unit, purchaseCount }]`; sin `q`, por compra más reciente (R4) |
| `GET /:id` | — | el producto, sus precios de los últimos 12 meses con sus cambios y sus compras (R5) |
| `PATCH /:id` | `{ name, version }` | `{ product, undo }` (R2.1) |
| `GET /:id/merge-candidates` | — | los productos del mismo comercio sin código de barras (R3.1) |
| `POST /merge` | `{ keepId, removeId }` | el producto unido; `422 not-mergeable` si alguno tiene código de barras o son de comercios distintos (R3.2, R3.3) |

## Eventos

Publica `products-merged { keepId, removeId }`. Escucha los de `purchases`.

## Unir (`rules.ts`)

En una transacción: los ítems de `removeId` pasan a `keepId` (por la fachada de `purchases`), las
claves de los dos quedan en `keepId`, y `removeId` se borra. La evolución y la inflación salen solas
porque se calculan al pedirlas (R3.4).

## Pantallas

- **1 · Productos (`useProducts`):** el buscador con espera de 250 ms entre teclas y un solo pedido en
  vuelo; `search(text)`, `open(id)`. Sin conexión, busca en lo último visto.
- **2 · El detalle (`useProduct`):** el gráfico de los precios por mes, «+8,2 % contra noviembre ·
  +41,0 % en 12 meses», la lista de compras (`openPurchase(id)`), `rename(name)` con «Deshacer» y
  `startMerge()` con la confirmación de R3.4.

## Cuentas (en `src/shared/analysis/`)

- **El precio del mes** (R5.2, el mismo que 07 · R2.2): Σ importes antes de descuentos ÷ Σ cantidades
  del mes, en centavos por unidad o por kilo (cantidades en milésimas: `Σamount × 1000 / Σquantity`,
  redondeado). Los ítems en negativo no cuentan.
- **Los cambios** (R5.3): contra el mes anterior con compras y contra el primero de los 12 meses, en
  porcentaje con un decimal.
- **La búsqueda** (R4.1): cada palabra normalizada debe ser comienzo de alguna palabra de
  `search_text` (`ILIKE` con prefijos sobre el índice trigram); con unos miles de productos alcanza.

## Seguridad

- **Datos:** productos y sus precios.
- **Quién:** solo con sesión.
- **Entrada de afuera:** búsqueda hasta 100 caracteres, nombres hasta 120; la búsqueda va con
  parámetros (nada del texto entra en la consulta como SQL); unir se controla en el servidor, no solo
  en la pantalla.
- **Secretos:** ninguno.
