# app (00 · La aplicación)

El marco: el menú, Inicio, Más, los estados de cada pantalla y los avisos. En la aplicación vive en
`src/app/modules/app/`, `src/app/shell/` y `src/app/platform/`. En el servidor tiene un módulo sin
tablas (`src/server/modules/app/`, solo `index.ts` y `routes.ts`) que arma lo que pinta Inicio con las
fachadas de otros módulos: no puede estar en `platform/`, que no conoce el negocio (ADR-007). La salud
y la versión sí son de la plataforma.

## Tablas

Ninguna.

## API

| Ruta | Qué devuelve |
|---|---|
| `GET /api/health` | `{ ok: true, version }`, sin sesión. Lo usa el despliegue |
| `GET /api/home` | Lo que pinta Inicio de una vez: `{ today, monthlySpending: { spentCents, lastMonthSoFarCents, changePercent, isFirstMonth } \| null, hasPurchases, receiptsAddress, pending: { receipts, notices } }` (`receiptsAddress` es nula si el buzón no está completo, ni en Configuración ni en el `.env`: entonces Inicio no ofrece el mail, 00 · R2.4). Arma la respuesta con las fachadas de `analysis`, `purchases`, `settings` y `receipt-upload` (`pending` es lo mismo que `GET /api/receipt-upload/pending`) |

Fuera de Inicio, el marco pide solo los tickets en curso y los avisos sin ver
(`GET /api/receipt-upload/pending`), en los casos de ADR-017.

## Eventos

No publica. Escucha, por el canal de `receipt-upload` (ADR-017), «cambiaron las compras» para volver a
pedir la pantalla a la vista.

## Pantallas

- **Marco (`shell/`):** `useShell()` arma qué se ve: la pantalla de entrar (sin sesión o con el
  candado de los 5 minutos), o el menú con la pantalla de la ruta. Lleva el tema (`packages/theme`),
  la conexión (`platform/connectivity`: `online`, `lastUpdatedAt`) y el aviso único con «Deshacer»
  (`platform/notices`: uno a la vez, 5 segundos; el de guardado, 8 segundos, 03 · R2.3).
- **Menú:** Inicio, Compras, Gastos, Productos y Más. Fuera de Inicio y Más, cada pantalla se baja recién al
  abrirla (`platform/lazy`, `views/standard/app/Lazy.tsx`); si todavía no se bajó y no hay conexión,
  dice «Sin conexión no se puede abrir esta pantalla.».
- **1 · Inicio (`useHome`):** `{ canUpload, uploadDisabledText, monthlySpending, firstTime,
  pendingReceipts, notice }`. `canUpload` = en línea (00 · R2.1). `firstTime` = sin compras
  (00 · R2.4). Pide `/api/home` (un solo pedido) al abrirse y al volver a la vista, nunca solo
  (00 · R3.7). Acciones: `upload()`, `openSpending()`, `openPending(id)`,
  `copyReceiptsAddress()`.
- **2 · Más (`useMore`):** la lista de destinos (Comercios, Exportar, Configuración, y Comparar
  lectores solo en la versión 2) y `signOut()`.
- **La hoja para cambiar un nombre (`useNameSheet`, la fachada `index.ts`):** la usan el producto, el
  comercio y la sucursal. Un campo con el nombre como está; vacío dice «El nombre no puede quedar
  vacío» y no manda nada; el mismo nombre tampoco. `sendRename(call, reload, failed)` lo manda y
  trae de nuevo lo que se ve: cambiado, da «Nombre cambiado» con «Deshacer», que manda el cambio
  inverso; si otro celular lo cambió (`409 stale`) o no llegó, lo dice. La vista es `views/standard/app/NameSheet.tsx`, sobre `EditSheet` de
  `ui/Sheet.tsx`, la misma hoja de corregir de la revisión.
- **Los estados de cada pantalla** (00 · R3.1 a R3.3) los da una pieza común: `loading` solo pasado
  medio segundo, `offline` con la hora de lo último visto, `empty` con su texto.

## Cuentas

`src/shared/format/` (00 · R4): importes, fechas (sin año si es del año en curso), horas, cantidades,
porcentajes y dólares. `src/shared/time/`: el mes en curso y «a esta altura» (lo calcula `analysis`).

## Seguridad

- **Datos:** ninguno propio; Inicio muestra el gasto del mes y la dirección de los tickets.
- **Quién:** solo con sesión; `/api/health` no dice nada más que la versión.
- **Entrada de afuera:** ninguna.
- **Secretos:** ninguno. El service worker solo guarda el armazón, nunca respuestas de `/api`.
- **Cabeceras** (las pone el Caddy de Super Tickets, ADR-005):
  - La política de contenido de toda la aplicación: `default-src 'self'; script-src 'self';
    style-src 'self'; img-src 'self' blob:; connect-src 'self'; frame-src 'self'; worker-src 'self';
    object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` (las fotos de la
    cámara se muestran como `blob:`; si el lector de QR de respaldo usa WebAssembly, se suma
    `'wasm-unsafe-eval'` a `script-src`, nada más). `google-button.html` tiene la suya (ver
    [sign-in](sign-in.md)).
  - `Strict-Transport-Security` (un año), `X-Content-Type-Options: nosniff`, `Referrer-Policy:
    no-referrer`, `Permissions-Policy: camera=(self), geolocation=(), microphone=()`.
  - Las respuestas de `/api` llevan solo las que sirven para un JSON y `Cache-Control: no-store`,
    salvo las copias chicas (ver [purchases](purchases.md)).
