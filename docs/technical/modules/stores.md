# stores (05 · Comercios)

Los comercios (uno por CUIT) y sus sucursales, sus nombres, su logo o su inicial, y unir dos
sucursales.

## Tablas (esquema `stores`)

| Tabla | Columnas |
|---|---|
| `stores` | `id`, `tax_id` (único, nulo para los comercios sin CUIT), `name`, `name_key` (el nombre normalizado, para R1.4; único entre los sin CUIT), `orphaned_at`, `version` |
| `branches` | `id`, `store_id`, `name` (el que se muestra: «383 · Av. San Martín 546»), `orphaned_at`, `version` |
| `branch_keys` | `branch_id`, `kind` (`number` \| `address`), `key` (normalizado): lo que reconoce la sucursal, también de las unidas (R2.5). Único por comercio |

## La fachada (`index.ts`)

- `resolve({ taxId, tradeName, branchNumber, branchAddress, storeId? }, tx)`: busca o crea el comercio
  (por CUIT; sin CUIT, por `name_key`, R1.4) y la sucursal (por número o, sin número, por dirección
  normalizada, R2.2). Devuelve `{ storeId, branchId | null, isNewStoreWithoutTaxId }`.
- `findWithoutTaxIdByName(name)`: para decidir si un ticket sin CUIT pasa por revisión (03 · R4.1).
- `summaries(ids)`: nombre, logo o inicial y color, para las otras pantallas.
- Escucha `purchase-changed` y `purchase-deleted`: marca `orphaned_at` en lo que quedó sin compras; una
  tarea lo borra al minuto si sigue igual (R1.5, R2.6).

## API (`/api/stores/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /` | — | `[{ id, name, logo \| null, initial, color, purchaseCount, lastPurchaseDate }]` |
| `GET /:id` | — | el comercio con su CUIT, sus sucursales (con cuántas compras cada una) y sus compras |
| `PATCH /:id` | `{ name, version }` | `{ store, undo }` (R1.3) |
| `PATCH /branches/:id` | `{ name, version }` | `{ branch, undo }` (R2.4) |
| `POST /branches/merge` | `{ keepId, removeId, keepName }` | la sucursal unida (R2.5). Sin deshacer: pide confirmación en la aplicación |

## Eventos

Publica `stores-merged` (para nada más que la pantalla a la vista). Escucha los de `purchases`.

## Pantallas

- **1 · Comercios (`useStores`):** la lista con logo o inicial y cuántas compras; `open(id)`.
- **2 · Un comercio (`useStore`):** `rename(name)` con «Deshacer»; cada sucursal con `rename` y
  `startMerge(id)`, que pide la otra sucursal y cuál nombre queda, y la confirmación con la
  consecuencia («Las 7 compras quedan en una sola sucursal…»).

## Cuentas

- **Normalizar** nombres y direcciones (`src/shared/text/`): sin mayúsculas, acentos, espacios de más
  ni abreviaturas comunes («Av.» = «Avenida»).
- **El logo** (R1.6): un mapa fijo CUIT → logo en `src/app/modules/stores/logos.ts`, con los SVG de
  Carrefour, Disco y Diarco en `views/standard/stores/logos/`. Cambiar el nombre no cambia el logo.
- **El color de la inicial:** uno de 8 colores de la paleta, elegido por un hash del `id` del
  comercio: siempre el mismo.

## Seguridad

- **Datos:** comercios y sucursales (datos públicos de empresas).
- **Quién:** solo con sesión.
- **Entrada de afuera:** nombres hasta 80 caracteres; unir exige dos sucursales del mismo comercio. Los
  nombres leídos del ticket se muestran como texto, nunca como HTML.
- **Secretos:** ninguno.
