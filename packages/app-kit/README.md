# @carlos-illobre/app-kit

Las piezas comunes de una aplicación web instalable (PWA), sin nada de ningún negocio:

- `./service-worker`: qué guarda el service worker y cómo atiende. Guarda solo el armazón (la página
  y lo que ella carga de `/assets/`), nunca respuestas de la API; la página llega siempre de la red
  y, sin conexión, se da la guardada; los archivos con huella se dan guardados. Una versión nueva
  espera hasta que la aplicación le pide que tome el lugar.
- `./update`: `takeWaitingVersion`, que le pide a la versión que espera que tome el lugar y recarga
  cuando lo toma.

- `./store`: `createStore` y `useStore`, un valor que avisa cuando cambia y que una vista de Preact
  sigue.
- `./api`: `createApi`, el único punto por donde la aplicación habla con su servidor: manda la
  versión del contrato, valida cada respuesta, se entera de si hay conexión y de cuándo contestó
  bien por última vez, y avisa si la sesión se cerró o si hace falta la versión nueva. Los errores
  llegan como un código. Con `bytes` manda un archivo crudo; una respuesta 204 llega como `null`.
  `file(ruta)` trae un archivo crudo (una imagen) como `Blob`, con la misma versión y los mismos
  errores.
- `./router`: `createRouter`, la ruta actual del navegador y cómo ir a otra.
- `./lazy`: `createLazy(updateRequired)` da `useLazy(load)`, lo que se baja recién al usarlo (una
  pantalla): mientras baja, nada; si no baja con red, es una versión vieja y pide la nueva; sin red,
  `'offline'`.
- `./last-seen`: `createLastSeen`, lo último que se vio de cada pantalla en esta sesión (solo en
  memoria): `useLastSeen(clave, datos)` da los datos de ahora o, si no hay, los últimos con esa
  clave; `clear()` los olvida al salir.
- `./notices`: `createNotices`, un solo aviso a la vez, con un botón opcional («Deshacer») y un
  tiempo para irse.

El `sw.ts` de cada aplicación solo conecta estas funciones con los eventos del navegador.

## De dónde sale

De `src/app/platform/offline/worker.ts`, `src/app/modules/frame/notices/update/`, `router.ts`,
`server/api.ts`, `view/notify.ts`, `last-seen.ts`, `lazy.ts` y `store.ts` de Ferrebress.
Qué cambió:

- El nombre de la caché lo da la aplicación.
- Sin lo que Ferrebress guarda para trabajar sin conexión (acá sin conexión no se entra).
- La llamada al servidor no reintenta ni encola: sin conexión contesta `offline` y cada pantalla
  decide.
- Un solo aviso a la vez, sin pila.
- Lo último visto va por clave y no por persona ni con su hora (la hora de la última respuesta la
  da `./api`), y se puede olvidar entero.
- La carga diferida recibe dónde avisar que hace falta la versión nueva, en lugar de importarlo, y
  no trae `useLoaded`. Todavía no vienen las pantallas abiertas.
