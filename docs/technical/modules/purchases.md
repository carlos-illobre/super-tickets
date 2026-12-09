# purchases (04 · Compras)

Las compras guardadas: guardarlas (las llama `receipt-upload`), listarlas por mes, corregirlas y
borrarlas.

## Tablas (esquema `purchases`)

| Tabla | Columnas |
|---|---|
| `purchases` | `id`, `store_id`, `branch_id` (nulo: «sin sucursal», 05 · R2.3), `trade_name` (la cadena impresa, 05 · R1.7), `date`, `time` (nulo), `receipt_number` (nulo), `total_cents`, `unit_count` (nulo), `lines_total_cents` y `discounts_total_cents` (guardados para listar rápido; se recalculan con cada cambio), `created_at`, `version` |
| `items` | `id`, `purchase_id`, `position`, `product_id`, `description`, `code` (nulo), `code_kind` (`barcode` \| `internal` \| nulo), `quantity_milli`, `unit` (`unit` \| `kg`), `unit_price_cents` (nulo), `amount_cents`, `merged_line_count` (para la tolerancia de 04 · R4.2) |
| `item_discounts` | `item_id`, `position`, `name`, `amount_cents` |
| `purchase_discounts` | `purchase_id`, `position`, `name`, `amount_cents` |
| `receipt_copies` | `purchase_id`, `position`, `kind` (`webp` \| `text`), `bytes` (`bytea`) o `text` |

Índices: `purchases(date, time)`; `purchases(store_id, receipt_number)` para el repetido;
`items(product_id)`. Las marcas «no cierra» y las de los renglones **no se guardan**: se calculan al
leer con la tolerancia vigente (R1.4; 08 · R2.2).

## La fachada (`index.ts`)

- `save({ read, readingId, copies, storeId, replaces }, also?)`: guarda una compra leída (`storeId`:
  el comercio elegido en la revisión, 05 · R1.4; `replaces`: la compra repetida que reemplaza,
  03 · R5.4, que no cuenta como repetido y se borra después de escribir la nueva, en la misma
  transacción, con «compra borrada»). Abre la transacción
  con el bus de eventos, pide a `stores` el comercio y la sucursal (`stores.resolve`), a `products`
  el producto de cada ítem (`products.resolveMany`), escribe la compra con los renglones juntados
  (`merged_line_count`) y las copias, corre `also(tx, { purchaseId, summary })` (lo que guarda quien
  llama: el aviso y el fin del ticket en curso) y publica «compra guardada». **Antes de escribir toma
  un candado de la base** (`pg_advisory_xact_lock`, uno solo para guardar compras) y busca el
  repetido dentro de la transacción: dos tickets iguales que terminan de leerse a la vez (dos PDF
  iguales en un mail, el mismo ticket por la cámara y por mail) no quedan guardados dos veces; el
  segundo devuelve `{ saved: false, duplicateOf }` y no escribe nada (03 · R5.1). `summary` es lo
  que dice el aviso «Guardada…»: la cadena, la fecha, el total, cuántos productos y si cierra.
- `detail(id)`: el detalle, el mismo de `GET /:id`. `hasAny()`: si hay alguna compra.
  `summaries(ids)`: el comercio y el total de cada compra, en lote (para la lista de costos de
  `settings`).
- `findDuplicate({ store, receiptNumber, date, time, totalCents }, except?)` (03 · R5.1): por el
  comercio (su CUIT o, sin CUIT, el sin CUIT de ese nombre: `stores.find`) y el número; sin número,
  por la fecha, la hora y el total (sin fecha o sin total, no hay repetido). `except`: la compra que
  se reemplaza.
- `correct(id, version, change)`: corrige en una transacción con el bus de eventos y publica «compra
  corregida»; devuelve el cambio inverso (`correct.ts`).
- `remove(id, version)`: borra con la versión que se vio (`404`, `409 stale`); el reemplazo (03 ·
  R5.4) usa lo mismo sin versión, dentro de su transacción (`remove.ts`).
- Para `analysis` (`facts.ts`): `firstMonth()`, `totals(from, to)` (fecha y total impreso de las
  compras de un tramo de días) e `items(from, to)` (producto, mes, importe antes de los descuentos y
  cantidad de los ítems de un tramo de meses), cada uno en una consulta.
- Para `export` y, por su `PurchaseFacts`, `products` y `stores`: `itemsOfProduct(productId)`, `productStats(ids)` (cuántas veces,
  último precio, comercios, última compra), `storeStats(ids | null)` (cuántas compras tiene
  cada comercio, la última fecha y sus cadenas impresas), `branchStats(storeId)` (compras por
  sucursal y sin sucursal, con la última fecha); para `export`, `allForExport()` (todas las compras
  con su detalle y el CUIT del comercio, de la más vieja a la más nueva, en cuatro consultas y un
  pedido a cada fachada, sin una consulta por fila) y `exportCounts()` (cuántas compras y cuántos
  ítems).
- **Lo que queda sin compras:** al guardar, corregir y borrar, calcula qué productos, comercios y
  sucursales se quedaron sin ítems ni compras y llama a `products.markOrphaned(ids, tx)` y
  `stores.markOrphaned(…, tx)`. El cambio inverso de «Deshacer» lleva esos identificadores, y al
  aplicarlo les quita la marca (ver «Deshacer» en el [README](README.md)).

## API (`/api/purchases/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /?month=YYYY-MM` | — (sin mes, el en curso) | `{ today, month, isCurrent, firstMonth, count, totalCents, purchases: [{ id, store, branch, date, time, totalCents, notBalancedByCents }] }` (R2). `firstMonth` es el mes de la primera compra (nulo sin ninguna): hasta ahí llega «anterior». Un mes mal escrito o posterior al en curso: `422 bad-month` |
| `GET /:id` | — | el detalle (R3.1, contrato `purchaseDetail`): la cadena con su inicial y su color (el logo llega con T062), sucursal, fecha, hora, número, ítems con su producto, lo pagado y si el renglón no da (`flagged`), los descuentos sobre la compra entera, importes, ahorro, total, `notBalancedByCents`, `copyCount`, `version` |
| `GET /:id/copies/:position` | — | la copia chica (WebP o texto), `Cache-Control: private, max-age=31536000, immutable`: una copia nunca cambia (si la compra se reemplaza, la nueva tiene otro `id`), así volver a mirarla no gasta datos. Se pide recién con «Ver ticket» |
| `PATCH /:id` | `{ version, change }` | `{ purchase, undo }`. `change` es uno de (contrato `purchaseChange`): `date`, `time`, `receiptNumber`, `total` (`{ value }`); `branch` (`{ number, address }`: la sucursal del comercio que coincide, o una nueva; vacía, «sin sucursal»); `store` (`{ storeId }`); `item` (`{ index, line }`: los descuentos del ítem van dentro de `line`), `addItem`, `removeItem`; `purchaseDiscount`, `addPurchaseDiscount`, `removePurchaseDiscount`. `undo` es el cambio inverso, listo para mandar: lleva los identificadores de lo de antes (`restoreBranch { branchId }`, `restoreStore { storeId, branchId, tradeName, productIds }`, `productId` en `item` y `addItem`) |
| `DELETE /:id` | `{ version }` (contrato `deleteBody`) | `204` (R5): con sus copias; publica `purchase-deleted` y lo que solo ella usaba queda sin compras |

Errores: `409 stale`, `422 required` (R4.7: fecha, total o un importe vacíos; el dato queda como
estaba), `404`. La compra se traba (`for update`) mientras se corrige.

## Eventos

Publica, dentro de la transacción: `purchase-saved { purchaseId, readingId? }`, `purchase-changed {
purchaseId, months, productIds }`, `purchase-deleted { purchaseId }`. Los escucha `receipt-reader`
(08 · R3.2) y, en la versión 2, `reader-comparison`.

Escucha, dentro de la misma transacción: `products-merged { keepId, removeId }` (pasa los ítems de
uno al otro, 06 · R3.4) y `branches-merged { keepId, removeId }` (pasa las compras, 05 · R2.5).

## Corregir (`rules.ts`)

- Cada cambio vuelve a hacer los controles (R4.2) con `src/shared/receipt/`, recalcula los totales
  guardados y, si cambió el código o la descripción, vuelve a unir el ítem con `products.resolve`
  (R4.3). Cambiar el comercio vuelve a unir todos los ítems sin código de barras y busca o crea la
  sucursal (R4.3).
- Lo que sale de la compra (gasto del mes, precio del mes, inflación) no se guarda: se calcula al
  pedirlo, así no hay nada que recalcular (R4.4, R4.6).

## Pantallas

- **1 · Compras (`usePurchases`, con `list.ts`):** `{ state, view: { title, summary, canGoPrevious,
  canGoNext, rows, empty } }`. `/purchases` es el mes en curso; `/purchases/month/YYYY-MM`, el mes
  que se pasó o que tocó Gastos (R2.3). Pasar de mes reemplaza la dirección, sin dejar cada paso en el
  historial. No hay «siguiente» en el mes en curso ni «anterior» antes de la primera compra. Sin
  ninguna compra, «Cargar ticket». Abierta desde Gastos, sigue marcado Gastos y arriba va «Volver».
  Acciones: `previous()`, `next()`, `open(id)`, `upload()`.
- **2 · El detalle (`usePurchase`, con `rules.ts` y `edit.ts`):** los datos listos para mostrar.
  Corregir usa las mismas hojas que la revisión (la fachada de `receipt-upload` da `openForm` y
  `sheetModel`): la compra se convierte en un borrador de la revisión (`draftOf`), lo escrito en la
  hoja en el cambio que se manda (`changeOf`), y la compra se ve como la devuelve el servidor, con las
  marcas calculadas de nuevo. Si queda vacío un dato obligatorio, la hoja dice «Falta la fecha. Sigue
  la de antes.» y no manda nada (R4.7). Cada cambio muestra «Deshacer»
  (`platform/notices`), que manda `undo`. `showReceipt()` abre las copias a pantalla completa con
  zoom (R3.2; `useReceipt` trae cada copia con `api.file` y suelta sus URL al cerrar; la copia en texto de un ticket que vino en el texto de un mail se ve como texto, con la nota «Llegó por mail: la copia es lo que traía el mail.»); `openProduct(index)`: el nombre del producto de un ítem lleva a su producto (R3.3; la vista es `ItemLine`, la misma de la revisión, donde el nombre no se toca); `delete()` con la confirmación de R5.1. Sin conexión, todo
  apagado (R4.5) y se ve la última vista (00 · R3.2, `platform/last-seen.ts`, de `app-kit`); la
  lista hace lo mismo con cada mes. Lo que no se vio dice que no se pudo traer.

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
