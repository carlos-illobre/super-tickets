# purchases (04 · Compras)

Las compras guardadas: guardarlas (las llama `receipt-upload`), listarlas por mes, corregirlas y
borrarlas.

## Tablas (esquema `purchases`)

| Tabla | Columnas |
|---|---|
| `purchases` | `id`, `store_id`, `branch_id` (nulo: «sin sucursal», 05 · R2.3), `date`, `time` (nulo), `receipt_number` (nulo), `total_cents`, `unit_count` (nulo), `lines_total_cents` y `discounts_total_cents` (guardados para listar rápido; se recalculan con cada cambio), `created_at`, `version` |
| `items` | `id`, `purchase_id`, `position`, `product_id`, `description`, `code` (nulo), `code_kind` (`barcode` \| `internal` \| nulo), `quantity_milli`, `unit` (`unit` \| `kg`), `unit_price_cents` (nulo), `amount_cents`, `merged_line_count` (para la tolerancia de 04 · R4.2) |
| `item_discounts` | `item_id`, `position`, `name`, `amount_cents` |
| `purchase_discounts` | `purchase_id`, `position`, `name`, `amount_cents` |
| `receipt_copies` | `purchase_id`, `position`, `kind` (`webp` \| `text`), `bytes` (`bytea`) o `text` |

Índices: `purchases(date, time)`; `purchases(store_id, receipt_number)` para el repetido;
`items(product_id)`. Las marcas «no cierra» y las de los renglones **no se guardan**: se calculan al
leer con la tolerancia vigente (R1.4; 08 · R2.2).

## La fachada (`index.ts`)

- `save(draft, tx)`: crea la compra desde una compra leída o revisada: pide a `stores` el comercio y
  la sucursal (`stores.resolve`), a `products` el producto de cada ítem (`products.resolveMany`), y
  publica «compra guardada».
- `findDuplicate({ taxId, storeId, receiptNumber, date, time, totalCents })` (03 · R5.1).
- `delete(id, tx)` (lo usa también el reemplazo, 03 · R5.4).
- Para `analysis`, `products` y `export`: `monthTotals(from, to)`, `itemsForMonths(from, to)`,
  `itemsOfProduct(productId)`, `allForExport()` (todo en lote, sin una consulta por fila).

## API (`/api/purchases/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /?month=YYYY-MM` | — | `{ month, count, totalCents, isCurrent, purchases: [{ id, store, branch, date, time, totalCents, notBalancedByCents }] }` (R2) |
| `GET /:id` | — | el detalle (R3.1): comercio con logo, sucursal, fecha, hora, número, ítems con producto, lo pagado, descuentos, total, ahorro, marcas, `version`, `copyCount` |
| `GET /:id/copies/:position` | — | la copia chica (WebP o texto), `Cache-Control: private, max-age=86400, immutable` |
| `PATCH /:id` | `{ version, change }` | `{ purchase, undo }`. `change` es uno de: `field` (comercio, sucursal, fecha, hora, número, total), `item` (cambiar uno), `addItem`, `removeItem`, `itemDiscount`, `purchaseDiscount`. `undo` es el cambio inverso, listo para mandar |
| `DELETE /:id` | `{ version }` | `204` (R5) |

Errores: `409 stale`, `422 required` (R4.7: comercio, fecha o total vacíos; el dato queda como
estaba), `404`.

## Eventos

Publica, dentro de la transacción: `purchase-saved { purchaseId, readingId? }`, `purchase-changed {
purchaseId, months, productIds }`, `purchase-deleted { purchaseId }`. Los escuchan `receipt-reader`
(08 · R3.2), `products` y `stores` (marcar lo que quedó sin compras, ver «Deshacer» en
[README](README.md)).

## Corregir (`rules.ts`)

- Cada cambio vuelve a hacer los controles (R4.2) con `src/shared/receipt/`, recalcula los totales
  guardados y, si cambió el código o la descripción, vuelve a unir el ítem con `products.resolve`
  (R4.3). Cambiar el comercio vuelve a unir todos los ítems sin código de barras y busca o crea la
  sucursal (R4.3).
- Lo que sale de la compra (gasto del mes, precio del mes, inflación) no se guarda: se calcula al
  pedirlo, así no hay nada que recalcular (R4.4, R4.6).

## Pantallas

- **1 · Compras (`usePurchases`):** `{ monthLabel, summary, purchases, canGoNext, empty }`. Arranca en
  el mes en curso o en el que pasó Gastos (R2.3); no hay «siguiente» en el mes en curso. Acciones:
  `previous()`, `next()`, `open(id)`.
- **2 · El detalle (`usePurchase`, con `state.ts`):** los datos listos para mostrar y, en cada campo,
  su marca. Corregir es en el lugar: `edit(field, value)` guarda al confirmar el campo; si queda vacío
  un dato obligatorio, dice qué falta y vuelve al anterior (R4.7). Cada cambio muestra «Deshacer»
  (`platform/notices`), que manda `undo`. `showReceipt()` abre las copias a pantalla completa con
  zoom (R3.2); `openProduct(id)` (R3.3); `delete()` con la confirmación de R5.1. Sin conexión, todo
  apagado (R4.5).

## Cuentas (en `src/shared/`)

- **Lo pagado** (`receipt/paid.ts`, R1.2): importe − sus descuentos − su parte de los descuentos sobre
  la compra entera, repartida en proporción al importe, con el método del mayor resto para que la
  suma dé exacto al centavo (E04: 6.000 y 4.000 con 1.000 → 5.400 y 3.600).
- **El ahorro** (R1.3): la suma de todos los descuentos.
- **El cierre** y **la tolerancia por renglón juntado** (R1.4, R4.2): `receipt/checks.ts`.

## Seguridad

- **Datos:** todas las compras de Carlos y las copias de sus tickets.
- **Quién:** solo con sesión.
- **Entrada de afuera:** cada cambio se valida con el contrato: importes enteros entre −10⁹ y 10⁹
  centavos, cantidades hasta 10⁶ milésimas, textos hasta 200 caracteres, fecha válida, hasta 300 ítems
  y 50 descuentos. La versión evita pisar un cambio con otro viejo.
- **Secretos:** ninguno. Las copias se sirven solo con sesión y como imagen o texto plano
  (`Content-Type` fijo, `X-Content-Type-Options: nosniff`).
