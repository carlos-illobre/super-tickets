# settings (08 · Configuración)

Los ajustes (la tolerancia y el lector elegido), los servicios (la IA y la casilla de los mails,
sellados en la base: ADR-018) y la pantalla que junta todo lo que se configura: el costo de las
lecturas (de `receipt-reader`), los celulares con la huella (de `sign-in`), la dirección para los
mails y el tema.

## Tablas (esquema `settings`)

| Tabla | Columnas |
|---|---|
| `settings` | `key`, `value` (`jsonb`), `version`. Claves: `balance-tolerance-cents` (arranca en 10000, R2.1) y `selected-reader` (arranca en `ai`, R1.1) |
| `services` | `name` (`anthropic-api-key`, `receipt-reader-model`, `mailbox-host`, `mailbox-user`, `mailbox-password`, `receipts-address`, `owner-mail-address`), `sealed` (`bytea`: el valor sellado con AES-256-GCM y la clave maestra, con el nombre como dato asociado; ADR-018), `updated_at`. Sin fila, vale la variable del `.env` del mismo dato (R7.3) |

## La fachada (`index.ts`)

`balanceToleranceCents()` y `selectedReader()`, con una copia en memoria que se renueva al cambiarlos.

Los servicios (ADR-018), también de la memoria, ya abiertos y con lo del `.env` donde no hay nada
guardado: `ai()` → `{ apiKey, model }` (cada uno o `undefined`), que el lector pide al empezar cada
lectura; `mailbox()` → la cuenta del buzón completa, o `null` si falta algún dato;
`onMailboxChange(listener)`, que avisa a `receipt-upload` al guardar los datos del mail; y
`receiptsAddress()`, la dirección de los tickets si el buzón está completo.

Al registrarse lee las siete filas de una vez, las abre con `SERVICES_MASTER_KEY` (una que no abre
se ignora y va a la auditoría como `service-unreadable`) y comprueba que el modelo del `.env`, si hay,
esté en `aiModels`: si no, no arranca (ADR-010).

**Los puertos** que conecta `modules.ts`: `Confirmations` (la fachada de `sign-in`:
`verify(session, proof)`), `ServiceChecks` (`ai({ apiKey, model })` y `mail(account)`, que `main.ts`
conecta con `checkKey` de `ai-extract` y `checkMailbox` de `mail-in`, y las pruebas con unos de
mentira) y `aiModels`, la lista de modelos con precio del lector.
## API (`/api/settings/…`)

| Ruta | Entra | Sale |
|---|---|---|
| `GET /` | — | Todo lo que pinta Configuración, de una vez: `{ balanceToleranceCents, toleranceVersion, receiptsAddress, readingCostThisMonthMicroUsd, readingCountThisMonth, devices, services }`. `services` es `{ canSave, models, ai: { apiKey, model }, mail: { host, user, password, receiptsAddress, ownerAddress, missing } }`: cada dato común es `{ value, source }` y cada clave `{ last4, source }` (nunca el valor: R7.2; `last4` es nulo si la clave tiene menos de 12 caracteres, para no mostrar casi toda), con `source` `app`, `server` o `none` (R7.3); `missing`, los nombres de los datos del mail que faltan (R7.7); `canSave`, si hay clave maestra (R7.10); `models`, los de `aiModels`. La tolerancia con su versión, para cambiarla; la dirección, nula si el servidor no tiene buzón; el gasto y la cantidad de lecturas del mes en curso, en la hora de Argentina, por `ReadingCosts`; `devices` es lo mismo que `GET /api/sign-in/trusted-devices` para esta sesión, por `TrustedDevices`, que `modules.ts` conecta con la fachada de `sign-in`. El lector elegido se suma en la versión 2, con su elección (R1.1) |
| `PUT /tolerance` | `{ balanceToleranceCents, version }` | `{ balanceToleranceCents, undo }`: entero de pesos, de 0 a 100.000 (R2.1) |
| `PUT /reader` | `{ reader, version }` | `{ reader, undo }`: solo uno de los registrados (R1.2) |
| `POST /services/ai/test` | `{ apiKey?, model }` | `{ ok: true }` o `{ ok: false, problem }`, con `problem` `rejected-key`, `unknown-model` o `unreachable` (R7.4). Sin `apiKey`, la que vale; sin ninguna, `rejected-key`. Tope: 10 por minuto por sesión (`429`) |
| `POST /services/mail/test` | `{ host, user, password? }` | `{ ok: true }` o `{ ok: false, problem }`, con `rejected` o `unreachable` (R7.4). Sin `password`, la que vale, solo si `host` y `user` son los que valen; si no, `400 password-required` (E21). El mismo tope |
| `PUT /services/ai` | `{ apiKey?, model, proof }` | `{ ok: true }` (R7.5, R7.6). `apiKey`: sin él, queda la que está; `null`, borra la guardada (E19); un texto, la reemplaza. `proof`: `{ passkey }` o `{ google }` (ADR-018). `403 confirmation-failed`, `503 no-master-key`, `400 bad-request` (incluye un modelo fuera de `models`) |
| `PUT /services/mail` | `{ host, user, password?, receiptsAddress, ownerAddress, proof }` | Lo mismo; guarda los cuatro datos comunes y la contraseña como `apiKey` arriba. Avisa a `onMailboxChange` (R7.7) |
| `GET /reading-costs?month=YYYY-MM` | — | `{ months: [{ month, totalMicroUsd }], readings: [{ id, startedAt, reader, imageCount, durationMs, costMicroUsd, ending, purchaseId, purchase }] }` (R3): los meses con lecturas, del más viejo al más nuevo, y las del mes pedido, la más nueva arriba, contados en la hora de Argentina. `purchase` es `{ storeName, totalCents }` de la compra que guardó la lectura, o `null` (R3.3). `400 invalid-month` si el mes no es `YYYY-MM` |

El costo de las lecturas lo lee por `ReadingCosts` (`monthCosts`, `monthlyTotals`), que declara en su
`index.ts` y `modules.ts` conecta con la fachada de `receipt-reader`: importarla directo cerraría un
ciclo (ver [la arquitectura](../architecture.md)). El comercio y el total de cada compra los pide
por `PurchaseSummaries` (`summaries(ids)`), conectado del mismo modo con la fachada de `purchases`. Quitar y volver una huella usan la API de
`sign-in` (`/api/sign-in/trusted-devices`).

## Eventos

No publica en el bus. La marca «no cierra» se calcula al leer, así cambiar la tolerancia vale para
todo sin recalcular (R2.2). Los datos del mail nuevos se avisan por `onMailboxChange` (fachada), no
por el bus: no son un cambio de las compras.

**Auditoría:** `service-changed` con `{ service: 'ai' | 'mail', changed: [...], cleared: [...] }`,
los nombres de los datos que cambiaron o se borraron, nunca sus valores (R7.8). Guardar lo mismo que
había no anota nada.

## Pantallas

- **1 · Configuración (`useSettings`):** todo de un pedido, que se repite después de cada cambio; la
  tolerancia (`tolerance.edit()` abre la hoja en pesos enteros; cambiada, «Tolerancia: $ 200» con
  «Deshacer»; fuera de rango, «La tolerancia va de $ 0 a $ 100.000»), el
  lector (oculto mientras haya uno solo, R1.1), el gasto en lecturas del mes (`openCosts()`), los
  celulares (`removeTrustedDevice(id)` con «Deshacer», `trustThisDevice()` si el celular puede y no la
  tiene), la dirección de los tickets con `copyAddress()` y la línea de R5.1, y el tema (el mismo
  almacén que el selector del marco, ADR-014).
- **1 · Servicios (`useServices`, en `services/`, que baja aparte con la hoja):** de la misma
  respuesta, cada servicio con sus renglones ya escritos («Clave: configurada, termina en …Xk9Q · del
  servidor»; «Faltan datos: la contraseña de aplicación»), `open('ai' | 'mail')` si `canSave` y hay
  conexión (R7.10, R7.11). La hoja (`ServiceSheetModel`): los campos con su valor (las claves,
  vacías), de dónde sale cada uno, el error de cada campo (con el contrato de `src/shared/`, R7.9),
  `test()` con `testState` `idle` → `testing` → `works` | `fails` y su texto (R7.4; un cambio en un
  campo vuelve a `idle`), `clearSecret()` (guarda con la clave en `null`), `save()`, `close()`.
  `save()` valida, pide la confirmación (`confirm.ts`: `confirm-options` y la huella con
  `signWithPasskey`; sin huella, `google` con el marco de Google de `sign-in`) y manda el cambio con
  la prueba; cancelada o rechazada, «No se guardó: hacía falta confirmar que sos vos» en la hoja
  (R7.5); guardada, cierra, avisa «Se guardó la IA» o «Se guardaron los datos del mail», sin
  «Deshacer», y vuelve a traer Configuración (R7.6).
- **2 · Lo que cuesta leer tickets (`useReadingCosts`):** el mes en curso y los anteriores, cada
  lectura con su fecha, lector, imágenes, tiempo, costo («US$ 0,012») y cómo terminó;
  la que guardó una compra dice «Comercio · total» y `openPurchase(id)` la abre (R3.3).

## Cuentas

Dólares con tres decimales por lectura y dos en los totales (`src/shared/format/`, 00 · R4.5), desde
micro-dólares.

## Seguridad

- **Datos:** los ajustes, el costo de las lecturas y la dirección de los tickets.
- **Quién:** solo con sesión.
- **Entrada de afuera:** la tolerancia, entero en el rango; el lector, de la lista; los servicios,
  con su contrato (R7.9; ADR-018): el modelo de `aiModels`, las direcciones, el servidor con un punto
  y sin ser una IP, las claves hasta 200 caracteres. La prueba de la confirmación la verifica
  `sign-in`.
- **Quién cambia los servicios:** con sesión **y** una confirmación nueva en el mismo pedido (huella
  o Google, de un solo uso). «Probar» pide solo la sesión, con su tope, y no saca la contraseña
  guardada hacia otro servidor (E21).
- **Secretos:** la clave de la IA y la contraseña de la casilla se escriben y no vuelven nunca: la
  respuesta lleva solo los últimos cuatro caracteres (R7.2). Ni ellas ni los demás datos van a la
  auditoría, a los registros ni a los mensajes de error. En la base, sellados (ADR-018); la clave
  maestra, solo en el `.env` (`SERVICES_MASTER_KEY`). La cuenta de Google que entra no se cambia desde
  la aplicación (`OWNER_GOOGLE_EMAIL`).
