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
- `summaries(ids)`: el nombre, el CUIT y la cadena que lo creó (`readName`); con `chainOf(summary,
  tradeName)`, cada compra muestra su cadena (R1.7) con su logo o su inicial y su color (ver «El
  logo»). El comercio mismo se muestra con `chainOf(summary, null)`: la cadena que lo creó, con el
  nombre que tiene. `branchNames(ids)`: el nombre de cada sucursal.
- `branchIn(branchId, storeId, tx)`: al cambiar el comercio de una compra (04 · R4.3), la sucursal
  del comercio nuevo que reconoce alguna de las claves de la de antes (el número primero, R2.2); si
  no hay, la crea con el mismo nombre y las mismas claves.
- `markOrphaned({ storeIds, branchIds }, tx)`: lo llama `purchases` con lo que se quedó sin compras;
  la tarea del minuto (`stores-orphans`) lo borra pasado un minuto (R1.5, R2.6). Lo marcado no se
  elige ni se encuentra (`/api/stores/choices`, `find`); `resolve` y `branchIn` no lo reutilizan:
  lo borran y crean de nuevo (E10).
- `reclaim({ storeIds, branchIds }, tx)`: lo llama `purchases` al aplicar el cambio inverso de
  «Deshacer», que trae el `storeId` y el `branchId`; les saca la marca y dice si siguen todos.
- **Lo que lee de las compras** lo declara como `PurchaseFacts` y lo conecta `main.ts` con la fachada
  de `purchases`, sin importarla (ver [la arquitectura](../architecture.md)): `storeStats(ids |
  null)` (cuántas compras tiene cada comercio, la fecha de la última y las cadenas impresas en sus
  tickets) y `branchStats(storeId)` (cuántas tiene cada sucursal y la última, y cuántas no tienen
  sucursal). Cada uno en una consulta.

## API (`/api/stores/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /` | — | `{ today, stores: [{ id, name, mark, purchaseCount, lastPurchaseDate }] }`, por nombre, solo los que tienen compras (05 · pantalla 1). `mark` es `{ logo \| null, initial, color }` |
| `GET /choices` | — | `{ stores: [{ id, name, taxId \| null }] }`, por nombre: la lista para elegir el comercio de un ticket en la revisión (R1.4; 03 · R4.3) |
| `GET /:id` | — | `{ today, store: { id, name, taxId \| null, mark, chains, version }, branches: [{ id, name, purchaseCount, lastPurchaseDate, version }], withoutBranchCount }` (05 · pantalla 2): `chains`, los nombres de las cadenas de sus compras como las muestra cada compra (R1.7), por nombre; las sucursales, por nombre. Sin la lista de compras, que la pantalla no muestra. Uno sin compras o que no existe: `404 not-found` |
| `PATCH /:id` | `{ name, version }` | `{ store: { id, name, version }, undo: { name, version } }` (R1.3): el nombre de 1 a 80 caracteres; otra versión, `409 stale`; uno sin compras o que no existe, `404 not-found`. No cambia lo que leen los tickets (`read_name`, `name_key`): ningún ticket nuevo se lo vuelve a cambiar y la cadena que lo creó se sigue reconociendo (R1.7) |
| `PATCH /branches/:id` | `{ name, version }` | `{ branch: { id, name, version }, undo }` (R2.4), igual |
| `POST /branches/merge` | `{ keepId, removeId, keepName }` | `{ branch: { id, name, version } }`: la sucursal unida, con el nombre elegido, que tiene que ser el de una de las dos (R2.5), y las claves de las dos; `422 not-mergeable` si son de comercios distintos, la misma o el nombre no es de ninguna; una que no existe, `404 not-found`. Sin deshacer: pide confirmación en la aplicación |

## Eventos

Publica `branches-merged { keepId, removeId }`, dentro de la transacción de unir: lo escucha
`purchases`, que pasa las compras de una sucursal a la otra. No escucha nada.

## Pantallas

- **1 · Comercios (`useStores`):** se abre desde Más (00 · R1.3). La lista con logo o inicial,
  cuántas compras y la fecha de la última; `open(id)`. Sin ninguno, «Cargar ticket».
- **2 · Un comercio (`useStoreDetail`):** su nombre (que se toca para cambiarlo, con la hoja del
  nombre del módulo app y «Deshacer»), su CUIT y, con más de una cadena, sus cadenas debajo (R1.7).
  Cada sucursal abre una hoja con «Cambiar nombre» y, si hay otra, «Unir con otra sucursal», que
  pide la otra sucursal, cuál nombre queda, y la confirmación con la consecuencia («Las 7 compras
  quedan en una sola sucursal…»).

## Cuentas

- **Normalizar** nombres y direcciones (`src/shared/text/`): sin mayúsculas, acentos, espacios de más
  ni abreviaturas comunes («Av.» = «Avenida»).
- **El logo** (R1.6, R1.7): lo decide el servidor, en `rules.ts` (`logoOf(taxId, printedChain)`), y
  viaja como `logo` en la marca de cada compra y de cada comercio: `carrefour`, `disco`, `diarco` o
  nulo. Hace falta el CUIT y la cadena impresa en el ticket: el CUIT de Disco (Jumbo Retail Argentina
  S.A.) `30708772964` es también el de Jumbo y Vea, y solo las compras cuya cadena es Disco llevan su
  logo. La cadena se reconoce por su primera palabra normalizada: `carrefour` con Carrefour (INC S.A.)
  `30687310434` («Carrefour Market» también), `disco` con `30708772964` y `diarco` con Diarco
  `30607371799` («Diarco Barrio» también). Una compra sin cadena leída usa la del comercio. Cambiar el
  nombre no cambia el logo, que sale de lo impreso. La aplicación pone el archivo de cada clave
  (`views/standard/stores/logos/`): el SVG de Carrefour tal cual y los PNG de la maqueta (10 a 13 KB)
  pasados a WebP de 80 px (el doble del círculo de 40 px), de unos 2 KB cada uno; Vite los sirve como
  archivos (no incrustados, por la política de contenido: `build.assetsInlineLimit: 0`) y se bajan
  recién al mostrarse. `StoreMark` (`views/standard/ui/`) muestra el logo o la inicial.
- **El color de la inicial:** uno de 8 colores de la paleta, elegido por un hash de la cadena
  normalizada: siempre el mismo, aunque se renombre el comercio, y distinto para cada cadena del
  mismo CUIT (R1.7).
- **Cambiar el nombre** (R1.3, R1.7): cambia `name`; `chainOf` muestra ese nombre solo en las compras
  cuya cadena impresa es la que creó el comercio (`read_name`); las de otras cadenas del mismo CUIT
  siguen con la suya.

## Seguridad

- **Datos:** comercios y sucursales (datos públicos de empresas).
- **Quién:** solo con sesión.
- **Entrada de afuera:** nombres de 1 a 80 caracteres; unir exige dos sucursales distintas del mismo
  comercio y uno de sus dos nombres, controlado en el servidor. Los
  nombres leídos del ticket se muestran como texto, nunca como HTML.
- **Secretos:** ninguno.
