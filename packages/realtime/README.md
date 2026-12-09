# @carlos-illobre/realtime

Un canal SSE abierto solo mientras la pantalla espera algo, sin nada de ningún negocio:

- `./server`: `createHub({ maxPendingBytes })` declara los temas (cada uno con la forma de lo que
  manda, un esquema con `safeParse`), guarda los canales abiertos y entrega lo que se publica a
  quienes escuchan ese tema; `beat()` es el latido (un comentario de SSE) y `close(motivo, dueño?)`
  cierra los de una sesión o todos. `openChannel(hub, c, dueño)` abre el SSE con Hono
  (`?topics=a&topics=b`); lo primero que llega es `hello`. Un canal que no lee se cierra pasado el
  tope de lo pendiente.
- `./browser`: `createRealtime({ path, fetch?, headers?, silenceMs?, onRefused? })`: un solo canal por
  pestaña, abierto solo mientras algo pide un tema (`want(tema, handler)`), con la pestaña a la vista
  y con red. Lee el SSE con `fetch` (no con `EventSource`, que se reconecta solo): si se corta, vuelve
  a abrir como mucho tres veces con espera creciente; si calla más que `silenceMs`, lo da por cortado;
  si el servidor lo rechaza, avisa y no insiste.

## De dónde sale

De `src/server/platform/realtime/` (`hub.ts`, `channel.ts`, `routes.ts`) y `src/app/platform/realtime/`
(`sse.ts`, `channel.ts`, `demand.ts`) de Ferrebress. Qué cambió:

- Sin las otras formas: no hay canales sin sesión, ni temas con parámetro, ni permisos por tema
  (`authorize`, `recheck`, `drop`), ni el estado inicial al suscribirse, ni sumar o sacar temas sin
  rehacer el canal (cuando cambian los temas pedidos, se vuelve a abrir), ni tope de canales por red.
- Sin el medidor de datos ni la espera que pide el servidor con 429.
- El dueño del canal es un texto (la sesión) que pone quien lo abre.
