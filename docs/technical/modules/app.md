# app (00 · La aplicación)

El marco: el menú, Inicio, Más, los estados de cada pantalla y los avisos. Solo vive en la
aplicación (`src/app/modules/app/`, `src/app/shell/`, `src/app/platform/`); en el servidor, la salud
y la versión son de la plataforma.

## Tablas

Ninguna.

## API

| Ruta | Qué devuelve |
|---|---|
| `GET /api/health` | `{ ok: true, version }`, sin sesión. Lo usa el despliegue |
| `GET /api/home` | Lo que pinta Inicio de una vez: `{ today, monthlySpending: { spentCents, lastMonthSoFarCents, changePercent } \| null, hasPurchases, receiptsAddress }`. Arma la respuesta con las fachadas de `analysis`, `purchases` y `settings` |

Los tickets en curso y los avisos sin ver los da `receipt-upload` (`GET /api/receipt-upload/pending`).

## Eventos

No publica. Escucha, por el canal de `receipt-upload` (ADR-017), «cambiaron las compras» para volver a
pedir la pantalla a la vista.

## Pantallas

- **Marco (`shell/`):** `useShell()` arma qué se ve: la pantalla de entrar (sin sesión o con el
  candado de los 5 minutos), o el menú con la pantalla de la ruta. Lleva el tema (`packages/theme`),
  la conexión (`platform/connectivity`: `online`, `lastUpdatedAt`) y el aviso único con «Deshacer»
  (`platform/notices`: uno a la vez, 5 segundos; el de guardado, 8 segundos, 03 · R2.3).
- **1 · Inicio (`useHome`):** `{ canUpload, uploadDisabledText, monthlySpending, firstTime,
  pendingReceipts, notice }`. `canUpload` = en línea (00 · R2.1). `firstTime` = sin compras
  (00 · R2.4). Pide `/api/home` y `/api/receipt-upload/pending` al abrir y al volver a la vista,
  nunca solo (00 · R3.7). Acciones: `upload()`, `openSpending()`, `openPending(id)`,
  `copyReceiptsAddress()`.
- **2 · Más (`useMore`):** la lista de destinos (Comercios, Exportar, Configuración, y Comparar
  lectores solo en la versión 2) y `signOut()`.
- **Los estados de cada pantalla** (00 · R3.1 a R3.3) los da una pieza común: `loading` solo pasado
  medio segundo, `offline` con la hora de lo último visto, `empty` con su texto.

## Cuentas

`src/shared/format/` (00 · R4): importes, fechas (sin año si es del año en curso), horas, cantidades,
porcentajes y dólares. `src/shared/time/`: el mes en curso y «a esta altura» (lo calcula `analysis`).

## Seguridad

- **Datos:** ninguno propio; Inicio muestra el gasto del mes y la dirección de los tickets.
- **Quién:** solo con sesión; `/api/health` no dice nada más que la versión.
- **Entrada de afuera:** ninguna.
- **Secretos:** ninguno. La política de contenido (`default-src 'self'`, sin código en línea,
  `frame-ancestors 'none'`) la pone Caddy para toda la aplicación (ADR-005). El service worker solo
  guarda el armazón, nunca respuestas de `/api`.
