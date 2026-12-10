# @carlos-illobre/server-kit

Las piezas comunes de un servidor Hono sobre Node, sin nada de ningún negocio:

- `createHttp`: Hono armado con lo que necesita toda API `/api/*`: la dirección real del celular
  (solo se le cree al proxy de confianza), `Cache-Control: no-store` (salvo que la ruta ponga el suyo), el tope del cuerpo, el contrato
  (la cabecera con la versión; una vieja recibe 426 `update-required`), que los cambios vengan del
  origen público y con JSON, y el límite de pedidos (429 con `Retry-After`). `upload(ruta, tope,
  …)` es un `PUT` que recibe un archivo crudo (`application/octet-stream`) con su propio tope (413
  `too-large`). `largeJson(ruta, tope, …)` es un `PUT` con JSON más grande que el tope común, con
  su propio tope.
- `fail`, `Refused`: los errores como `{ error: código }`.
- `addHealth`: `/api/health`, que solo dice la versión.
- `readBody`: valida el cuerpo con un esquema (zod u otro con `safeParse`).
- `createRateLimiter`: ventanas fijas en memoria, barridas de vez en cuando.
- `createEvents`: avisos entre módulos dentro de la transacción de Kysely; lo que va después de
  confirmar corre recién al confirmar.
- `createShutdown`: el apagado ordenado, que espera las tareas en curso.
- `systemClock`, `fixedClock`, `newId` (UUID v7).
- `createSealer(clave)`: sella y abre textos con AES-256-GCM (`seal(texto, contexto)`,
  `open(sellado, contexto)`), con un vector al azar cada vez y el contexto como dato asociado, para
  guardar secretos en la base con una clave que vive fuera de ella. Lo que no abre da `SealError`.

## De dónde sale

De `src/server/platform/` de Ferrebress (`http.ts`, `guards.ts`, `limits/rate-limit.ts`, `events.ts`,
`ids.ts`, `clock.ts`). Qué cambió:

- Sin la cabecera propia de Ferrebress: el nombre de la cabecera del contrato, su versión mínima, el
  origen y los topes se pasan al armarlo.
- Los eventos son genéricos: el proyecto dice qué eventos hay y qué lleva cada uno.
- `upload` y `largeJson` son nuevos: Ferrebress no recibe archivos ni borradores grandes.
- El sello es nuevo: Ferrebress no guarda secretos en la base.
- El apagado ordenado es nuevo (Super Tickets espera una lectura en curso antes de apagarse).
- Todavía no vienen `device.ts`, `device-names.ts` ni los límites de un solo uso: llegan con la
  entrada (sign-in).
