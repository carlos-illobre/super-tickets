# stores (05 · Comercios)

Los comercios (uno por CUIT) y sus sucursales, sus nombres, su logo o su inicial, y unir dos
sucursales.

## Tablas (esquema `stores`)

| Tabla | Columnas |
|---|---|
| `stores` | `id`, `tax_id` (único, nulo para los comercios sin CUIT), `name`, `read_name` (la cadena impresa en el ticket que lo creó, para R1.7), `name_key` (el nombre normalizado, para R1.4; único entre los sin CUIT), `orphaned_at`, `version` |
| `branches` | `id`, `store_id`, `name` (el que se muestra: «383 · Av. San Martín 546»), `orphaned_at`, `version` |
| `branch_keys` | `branch_id`, `kind` (`number` \| `address`), `key` (normalizado): lo que reconoce la sucursal, también de las unidas (R2.5). Único por comercio |

## La fachada (`index.ts`)

- `resolve({ taxId, tradeName, branchNumber, branchAddress, storeId? }, tx)`: busca o crea el comercio
  (por CUIT; sin CUIT, por `name_key`, R1.4) y la sucursal (por número o, sin número, por dirección
  normalizada, R2.2). Con `storeId` (el elegido en la revisión, R1.4) usa ese, si todavía existe;
  si no, busca o crea como siempre. Un comercio nuevo sin CUIT se crea recién acá, al guardar.
  Devuelve `{ storeId, branchId | null, isNewStoreWithoutTaxId }`.
- `findWithoutTaxIdByName(name)`: para decidir si un ticket sin CUIT pasa por revisión (03 · R4.1).
- `find(taxId, name)`: el comercio de ese CUIT o, sin CUIT, el sin CUIT de ese nombre, sin crearlo:
  para buscar el repetido (03 · R5.1).
- `summaries(ids)`: el nombre y la cadena que lo creó (`readName`); con `chainOf(summary,
  tradeName)`, cada compra muestra su cadena (R1.7) con su inicial y su color. `branchNames(ids)`:
  el nombre de cada sucursal.
- `branchIn(branchId, storeId, tx)`: al cambiar el comercio de una compra (04 · R4.3), la sucursal
  del comercio nuevo que reconoce alguna de las claves de la de antes (el número primero, R2.2); si
  no hay, la crea con el mismo nombre y las mismas claves.
- `markOrphaned({ storeIds, branchIds }, tx)`: lo llama `purchases` con lo que se quedó sin compras;
  la tarea del minuto (`stores-orphans`) lo borra pasado un minuto (R1.5, R2.6). Lo marcado no se
  elige ni se encuentra (`/api/stores/choices`, `find`); `resolve` y `branchIn` no lo reutilizan:
  lo borran y crean de nuevo (E10).
- `reclaim({ storeIds, branchIds }, tx)`: lo llama `purchases` al aplicar el cambio inverso de
  «Deshacer», que trae el `storeId` y el `branchId`; les saca la marca y dice si siguen todos.
- **Lo que lee de las compras** (cuántas tiene cada sucursal y la última) lo declara como
  `PurchaseFacts` y lo conecta `main.ts` con la fachada de `purchases`, sin importarla (ver [la
  arquitectura](../architecture.md)).

## API (`/api/stores/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /` | — | `[{ id, name, logo \| null, initial, color, purchaseCount, lastPurchaseDate }]`, por nombre (05 · pantalla 1) |
| `GET /choices` | — | `{ stores: [{ id, name, taxId \| null }] }`, por nombre: la lista para elegir el comercio de un ticket en la revisión (R1.4; 03 · R4.3) |
| `GET /:id` | — | `{ store: { id, name, taxId \| null, logo, initial, color, version }, branches: [{ id, name, purchaseCount, lastPurchaseDate, version }], withoutBranchCount }` (05 · pantalla 2): sin la lista de compras, que la pantalla no muestra |
| `PATCH /:id` | `{ name, version }` | `{ store, undo }` (R1.3) |
| `PATCH /branches/:id` | `{ name, version }` | `{ branch, undo }` (R2.4) |
| `POST /branches/merge` | `{ keepId, removeId, keepName }` | la sucursal unida (R2.5). Sin deshacer: pide confirmación en la aplicación |

## Eventos

Publica `branches-merged { keepId, removeId }`, dentro de la transacción de unir: lo escucha
`purchases`, que pasa las compras de una sucursal a la otra. No escucha nada.

## Pantallas

- **1 · Comercios (`useStores`):** la lista con logo o inicial y cuántas compras; `open(id)`.
- **2 · Un comercio (`useStore`):** `rename(name)` con «Deshacer»; cada sucursal con `rename` y
  `startMerge(id)`, que pide la otra sucursal y cuál nombre queda, y la confirmación con la
  consecuencia («Las 7 compras quedan en una sola sucursal…»).

## Cuentas

- **Normalizar** nombres y direcciones (`src/shared/text/`): sin mayúsculas, acentos, espacios de más
  ni abreviaturas comunes («Av.» = «Avenida»).
- **El logo** (R1.6): un mapa fijo CUIT → logo en `src/app/modules/stores/logos.ts`, con los logos de
  Carrefour (SVG), Disco y Diarco en `views/standard/stores/logos/`. Los PNG originales de la maqueta
  (10 a 13 KB) se pasan a WebP de 80 px (el doble del círculo de 40 px), de unos 2 KB cada uno, y se
  bajan con la pantalla que los muestra. Cambiar el nombre no cambia el logo. Los CUIT del mapa:
  Carrefour (INC S.A.) `30687310434`, Disco (Jumbo Retail Argentina S.A.) `30708772964` y Diarco
  `30607371799`. El CUIT de Disco es también el de Jumbo y Vea: con el mapa por CUIT solo, los tres
  saldrían con el logo de Disco. Cómo se distinguen es una regla que está definiendo Carlos (05); el
  mapa toma la forma que diga esa regla.
- **El color de la inicial:** uno de 8 colores de la paleta, elegido por un hash de la cadena
  normalizada: siempre el mismo, aunque se renombre el comercio, y distinto para cada cadena del
  mismo CUIT (R1.7).

## Seguridad

- **Datos:** comercios y sucursales (datos públicos de empresas).
- **Quién:** solo con sesión.
- **Entrada de afuera:** nombres hasta 80 caracteres; unir exige dos sucursales del mismo comercio. Los
  nombres leídos del ticket se muestran como texto, nunca como HTML.
- **Secretos:** ninguno.
