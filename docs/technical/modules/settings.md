# settings (08 · Configuración)

Los ajustes (la tolerancia y el lector elegido) y la pantalla que junta todo lo que se configura:
el costo de las lecturas (de `receipt-reader`), los celulares con la huella (de `sign-in`), la
dirección para los mails y el tema.

## Tablas (esquema `settings`)

| Tabla | Columnas |
|---|---|
| `settings` | `key`, `value` (`jsonb`), `version`. Claves: `balance-tolerance-cents` (arranca en 10000, R2.1) y `selected-reader` (arranca en `ai`, R1.1) |

## La fachada (`index.ts`)

`balanceToleranceCents()` y `selectedReader()`, con una copia en memoria que se renueva al cambiarlos.

## API (`/api/settings/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /` | — | Todo lo que pinta Configuración, de una vez: `{ balanceToleranceCents, toleranceVersion, receiptsAddress, readingCostThisMonthMicroUsd, readingCountThisMonth, devices }`. La tolerancia con su versión, para cambiarla; la dirección, nula si el servidor no tiene buzón; el gasto y la cantidad de lecturas del mes en curso, en la hora de Argentina, por `ReadingCosts`; `devices` es lo mismo que `GET /api/sign-in/trusted-devices` para esta sesión, por `TrustedDevices`, que `modules.ts` conecta con la fachada de `sign-in`. El lector elegido se suma en la versión 2, con su elección (R1.1) |
| `PUT /tolerance` | `{ balanceToleranceCents, version }` | `{ balanceToleranceCents, undo }`: entero de pesos, de 0 a 100.000 (R2.1) |
| `PUT /reader` | `{ reader, version }` | `{ reader, undo }`: solo uno de los registrados (R1.2) |
| `GET /reading-costs?month=YYYY-MM` | — | `{ months: [{ month, totalMicroUsd }], readings: [{ id, startedAt, reader, imageCount, durationMs, costMicroUsd, ending, purchaseId, purchase }] }` (R3): los meses con lecturas, del más viejo al más nuevo, y las del mes pedido, la más nueva arriba, contados en la hora de Argentina. `purchase` es `{ storeName, totalCents }` de la compra que guardó la lectura, o `null` (R3.3). `400 invalid-month` si el mes no es `YYYY-MM` |

El costo de las lecturas lo lee por `ReadingCosts` (`monthCosts`, `monthlyTotals`), que declara en su
`index.ts` y `modules.ts` conecta con la fachada de `receipt-reader`: importarla directo cerraría un
ciclo (ver [la arquitectura](../architecture.md)). El comercio y el total de cada compra los pide
por `PurchaseSummaries` (`summaries(ids)`), conectado del mismo modo con la fachada de `purchases`. Quitar y volver una huella usan la API de
`sign-in` (`/api/sign-in/trusted-devices`).

## Eventos

Ninguno: la marca «no cierra» se calcula al leer, así cambiar la tolerancia vale para todo sin
recalcular (R2.2).

## Pantallas

- **1 · Configuración (`useSettings`):** todo de un pedido, que se repite después de cada cambio; la
  tolerancia (`tolerance.edit()` abre la hoja en pesos enteros; cambiada, «Tolerancia: $ 200» con
  «Deshacer»; fuera de rango, «La tolerancia va de $ 0 a $ 100.000»), el
  lector (oculto mientras haya uno solo, R1.1), el gasto en lecturas del mes (`openCosts()`), los
  celulares (`removeTrustedDevice(id)` con «Deshacer», `trustThisDevice()` si el celular puede y no la
  tiene), la dirección de los tickets con `copyAddress()` y la línea de R5.1, y el tema (el mismo
  almacén que el selector del marco, ADR-014).
- **2 · Lo que cuesta leer tickets (`useReadingCosts`):** el mes en curso y los anteriores, cada
  lectura con su fecha, lector, imágenes, tiempo, costo («US$ 0,012») y cómo terminó;
  la que guardó una compra dice «Comercio · total» y `openPurchase(id)` la abre (R3.3).

## Cuentas

Dólares con tres decimales por lectura y dos en los totales (`src/shared/format/`, 00 · R4.5), desde
micro-dólares.

## Seguridad

- **Datos:** los ajustes, el costo de las lecturas y la dirección de los tickets.
- **Quién:** solo con sesión.
- **Entrada de afuera:** la tolerancia, entero en el rango; el lector, de la lista.
- **Secretos:** la clave de la IA **no** se ve ni se cambia desde acá (está solo en el `.env`). La
  dirección de Carlos para los mails tampoco se cambia desde la aplicación (`OWNER_MAIL_ADDRESS`).
