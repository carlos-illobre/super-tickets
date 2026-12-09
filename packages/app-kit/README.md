# @carlos-illobre/app-kit

Las piezas comunes de una aplicación web instalable (PWA), sin nada de ningún negocio:

- `./service-worker`: qué guarda el service worker y cómo atiende. Guarda solo el armazón (la página
  y lo que ella carga de `/assets/`), nunca respuestas de la API; la página llega siempre de la red
  y, sin conexión, se da la guardada; los archivos con huella se dan guardados. Una versión nueva
  espera hasta que la aplicación le pide que tome el lugar.
- `./update`: `takeWaitingVersion`, que le pide a la versión que espera que tome el lugar y recarga
  cuando lo toma.

El `sw.ts` de cada aplicación solo conecta estas funciones con los eventos del navegador.

## De dónde sale

De `src/app/platform/offline/worker.ts` y `src/app/modules/frame/notices/update/` de Ferrebress.
Qué cambió:

- El nombre de la caché lo da la aplicación.
- Sin lo que Ferrebress guarda para trabajar sin conexión (acá sin conexión no se entra).
- Todavía no vienen el router, la carga diferida, las pantallas abiertas, la llamada al servidor ni
  los avisos: llegan con la entrega 2, cuando hay más de una pantalla.
