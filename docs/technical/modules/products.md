# products (06 · Productos)

Qué es el mismo producto, su nombre y su unidad, unir dos productos y la evolución de su precio.

## Tablas (esquema `products`)

| Tabla | Columnas |
|---|---|
| `products` | `id`, `barcode` (13 dígitos, único, nulo), `store_id` (nulo si tiene código de barras; obligatorio si no, R1.2), `name`, `unit` (`unit` \| `kg`), `search_text` (nombre, descripciones y códigos normalizados, con índice `pg_trgm`: la extensión la crea la migración; PGlite la trae en las pruebas, `packages/storage`), `orphaned_at`, `version` |
| `product_keys` | `product_id`, `store_id`, `kind` (`internal-code` \| `description`), `key` (normalizado): lo que reconoce un producto sin código de barras, también de los unidos (R3.4). Único por `(store_id, kind, key)` |

## La fachada (`index.ts`)

- `resolveMany(items, storeId, tx)`: para cada ítem, por código de barras (R1.1, 12 → 13 dígitos), por
  código interno del comercio (R1.2) o por descripción normalizada del comercio (R1.3); si no hay,
  crea el producto con el nombre limpio y la unidad (R1.4, R2.1, R2.2). En lote.
- `summaries(ids)`: nombre y unidad para el detalle de la compra.
- `markOrphaned(ids, tx)`: lo llama `purchases` con los productos que se quedaron sin ítems; la
  tarea del minuto (`products-orphans`) los borra con sus claves pasado un minuto (R1.7). `resolveMany`
  no reutiliza un producto marcado: lo borra y crea otro (E19).
- `reclaim(ids, tx)`: lo llama `purchases` al aplicar el cambio inverso de «Deshacer», que trae el
  `productId`; les saca la marca y dice si siguen todos (si la tarea ya los borró, la compra responde
  `409 stale`).
- **Lo que lee de las compras** lo declara como `PurchaseFacts` (`itemsOfProduct`, `productStats(ids |
  null)`: cuántas veces, el último precio no vacío, los comercios y la última compra) y
  lo conecta `main.ts` con la fachada de `purchases`: no la importa, porque `purchases` depende de
  `products` (ver [la arquitectura](../architecture.md)).

## API (`/api/products/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /?q=texto` | — | `{ products }`: hasta 50 `{ id, name, unit, storeName, lastUnitPriceCents, purchaseCount, searchText }`, del comprado más recientemente al más viejo (R4.2). `storeName` es nulo si tiene código de barras y se compró en más de un comercio («varios comercios», R4.3); `searchText` es lo que encuentra la búsqueda, para buscar sin conexión en lo último visto. `q` de más de 100 caracteres: `422 bad-query`. Tres consultas: los productos (o, sin `q`, las compras primero), las compras y los comercios |
| `GET /:id` | — | `{ today, product, months, lastChange, yearChangePercent, purchases }`: el producto (`code` y `codeKind`: el de barras, los internos o ninguno; `storeName` solo sin código de barras), el precio de cada mes con compras de los últimos 12 con su cambio contra el anterior, el último cambio y el de 12 meses (R5.3), y sus compras, la más nueva arriba, con la cadena impresa en su ticket (R5.4; 05 · R1.7). Uno marcado sin compras, o que no existe: `404 not-found` |
| `PATCH /:id` | `{ name, version }` | `{ product, undo }` (R2.1): el nombre sin espacios de más, de 1 a 120 caracteres (si no, `400`); `search_text` suma el nombre nuevo, así lo de antes se sigue encontrando; `undo` es el nombre de antes con la versión nueva. Otra versión: `409 stale`; uno que no existe: `404 not-found` |
| `GET /:id/merge-candidates` | — | `{ products }`, con la forma de la lista: los productos del mismo comercio sin código de barras, salvo ese (R3.1); con código de barras, ninguno (R3.2). La pantalla busca en ellos con su `searchText` |
| `POST /merge` | `{ keepId, removeId }` | `{ product }`: el producto unido, con su nombre y los códigos internos de los dos; `422 not-mergeable` si alguno tiene código de barras, son de comercios distintos o es el mismo (R3.2, R3.3); `404` si alguno no existe |

## Eventos

Publica `products-merged { keepId, removeId }`, dentro de la transacción de unir: lo escucha
`purchases`, que pasa los ítems. No escucha nada.

## Unir (`rules.ts`)

En una transacción: las claves de los dos quedan en `keepId`, se publica `products-merged` (y
`purchases` pasa los ítems de `removeId` a `keepId`), y `removeId` se borra. La evolución y la inflación salen solas
porque se calculan al pedirlas (R3.4).

## Pantallas

- **1 · Productos (`useProducts`):** un destino del menú (00 · R1.3). El buscador con espera de 250 ms
  entre teclas y un solo pedido en vuelo (lo que se escribe mientras tanto se pide al volver); mientras
  llega lo nuevo se ve lo anterior. `search(text)`, `clear()`, `open(id)`. Sin conexión, busca en lo
  último visto: la lista sin nada escrito, filtrada en la aplicación con su `searchText` y las mismas
  palabras empezadas. Sin ningún producto, «Cargar ticket».
- **2 · El detalle (`useProduct`):** `/products/:id`, deja marcado el destino desde el que se abrió.
  El gráfico de línea de los precios por mes en los 12 meses; tocar la franja de un mes lo elige
  (`select(index)`) y arriba se ve su precio y su cambio. Debajo, «+8,2 % contra noviembre · +41,0 % en
  12 meses» y la tabla de cada mes; la lista de compras (`openPurchase(id)`), `rename()` con la hoja
  del nombre (la del módulo app) y «Deshacer», y, sin código de barras, «Unir con otro» (`merge.start()`).
- **Unir con otro (`useMerge`):** `/products/:id/merge`. Trae el producto y sus candidatos; busca en
  ellos en la aplicación con las mismas palabras empezadas. Elegir uno pide la confirmación de R3.4
  (`ConfirmSheet`); unidos, vuelve al producto. Se trae con `useLoaded` de `platform`, el
  mismo de Gastos; un `404` dice que el producto ya no existe.

## Cuentas (en `src/shared/analysis/`)

- **El precio del mes** (R5.2, el mismo que 07 · R2.2): Σ importes antes de descuentos ÷ Σ cantidades
  del mes, en centavos por unidad o por kilo (cantidades en milésimas: `Σamount × 1000 / Σquantity`,
  redondeado). Los ítems en negativo no cuentan.
- **Los cambios** (R5.3): contra el mes anterior con compras y contra el primero de los 12 meses, en
  porcentaje con un decimal.
- **La búsqueda** (R4.1): cada palabra normalizada (`src/shared/text`, así no lleva comodines) debe ser
  comienzo de alguna palabra de `search_text`: `search_text like '%palabra%'` (usa el índice de
  trigramas) y `' ' || search_text like '% palabra%'` (que empiece una palabra). Con unos miles de
  productos alcanza. `search_text` nace con el nombre limpio, la descripción y el código de la primera
  compra; suma el nombre que le pone Carlos (R2.1) y lo del producto que se le une (R3.4).

## Seguridad

- **Datos:** productos y sus precios.
- **Quién:** solo con sesión.
- **Entrada de afuera:** búsqueda hasta 100 caracteres, nombres hasta 120; la búsqueda va con
  parámetros (nada del texto entra en la consulta como SQL); unir se controla en el servidor, no solo
  en la pantalla.
- **Secretos:** ninguno.
