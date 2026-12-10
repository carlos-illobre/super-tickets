# ADR-005: La aplicación: Preact, Vite, PWA y la vista aparte

**Estado:** aceptado. Toma los ADR-002, ADR-013 y ADR-019 de Ferrebress.

## Contexto

Una sola aplicación web instalable, primero el celular, con datos móviles que se pagan
(constitución, III). La vista es intercambiable: toda la lógica y el estado de una pantalla fuera de
los componentes (XII). La maqueta aprobada es la 3, en un solo archivo HTML.

## Opciones

| Para | Opción | A favor | En contra |
|---|---|---|---|
| Pantallas | **Preact** | La forma de React en unos 4 KB en vez de unos 60 KB: menos datos móviles en cada versión; la misma que Ferrebress, así `packages/app-kit` sirve a los dos | Menos bibliotecas propias (las de React andan con `preact/compat`) |
| | React (como Cocinadas) | El más usado | Más peso; `app-kit` tendría que servir a dos bibliotecas |
| | Sin biblioteca | Lo más liviano | Hay que inventar cómo actualizar la pantalla |
| Armado | **Vite** | Rápido; parte el código por módulo y lo baja recién al abrirlo | — |
| Instalable | **PWA con un service worker propio** (`sw.ts` con `packages/app-kit`), como Ferrebress | Se instala sin tienda; la versión nueva se toma al abrir de nuevo (00 · R1.5); guarda solo el armazón, que es lo que se decidió abajo | Hay que mantenerlo (unas 100 líneas, probadas) |
| | `vite-plugin-pwa` (Workbox) | Hecho | Por defecto guarda de antemano todos los pedazos; ajustarlo a «solo el armazón» y a «la versión nueva espera hasta que la aplicación la pide» es configurar casi lo mismo que escribirlo |
| Estilos | **CSS común con variables y `@layer`** | Los tokens de la maqueta 3 pasan tal cual; cambiar la estética es tocar CSS | Cuidar los nombres de clase |
| Piezas | **Propias**, copiadas de la maqueta 3 | Tienen el aspecto aprobado | Las difíciles (hojas que suben, zoom) se hacen siguiendo las guías WAI-ARIA |

## Decisión

- **Preact con hooks, Vite, PWA, CSS común y piezas propias.**
- **La vista aparte** (el ADR-019 de Ferrebress, sin las capas del teclado): cada módulo de
  `src/app/modules/` tiene el modelo de cada pantalla (`use<Screen>.ts`), un hook que devuelve los
  datos listos para mostrar y las acciones con nombre; `src/app/views/standard/` los dibuja. Los
  modelos no importan vistas, ni JSX, ni CSS; una vista solo importa `model.ts` de los módulos (o
  el de una de sus partes) y `platform/view/` de la plataforma. Lo controla dependency-cruiser y el
  control de `views` de `packages/checks`.
- **El contrato de la vista** (`src/app/platform/view/`): los avisos se piden con `notify(…)` y la
  vista los dibuja; los textos salen de los `texts.ts` de los módulos; cada control tiene su rol y su
  nombre accesible, que usan las pruebas.
- **Las pruebas de los escenarios** usan un conductor por pantalla (`kit`) que busca por rol y texto:
  una vista nueva se prueba con las mismas pruebas.
- **El service worker** guarda de antemano solo el armazón con que arranca la aplicación (el HTML,
  el JS y el CSS de la pantalla de entrar y del marco, los íconos), para abrir rápido y para mostrar
  «Hace falta conexión para entrar» sin red (01 · R2.5). Los pedazos de cada módulo (y el lector de
  QR de respaldo, ZXing, que solo usa Safari) **no se bajan de antemano**: se guardan la primera vez
  que se abren (sus nombres llevan la huella del contenido, así que no cambian sin cambiar de
  nombre). Así una versión nueva baja solo lo que cambió del armazón, y nadie baja lo que no usa.
  Nunca guarda respuestas de `/api`.
- **La versión nueva** se baja al abrir (el navegador mira el service worker en cada apertura; no
  hay `update()` periódico) y espera, sin `skipWaiting` mientras la aplicación está en uso. **Al
  abrirla, antes de la pantalla de entrar,** si hay una versión esperando, la activa y recarga: en un
  celular la aplicación instalada casi nunca se cierra del todo, y la regla pide tomarla «la próxima
  vez que se abre» (00 · R1.5). No se pierde nada: al abrir siempre se entra de nuevo (01 · R3.1).
  Si mientras tanto el servidor ya no acepta el contrato de la versión abierta (`426`, ver
  [modules](../modules/README.md)), la toma en ese momento.
- **Lo último que se vio** (00 · R3.2) vive en la memoria de la pestaña, por pantalla, con la hora en
  que llegó; al perder la conexión, la pantalla lo muestra con «Sin conexión · Última actualización:
  …» y apaga lo que cambia datos. Al volver la conexión (`online`), se pide de nuevo la pantalla a la
  vista. No hay sondeo.
- **El peso del arranque** (lo que se baja para ver la pantalla de entrar) tiene un tope de 60 KB
  comprimidos, controlado en `pnpm check`. Cada módulo se baja recién al abrirlo. Una fachada que
  usa el arranque arrastra todo lo que nombra, aunque solo lo use otra pantalla: por eso una parte
  que se baja aparte (la cámara, la revisión) tiene su propia fachada y sus textos en su carpeta
  (`receipt-upload/review/model.ts`), que una vista también puede importar.

## Consecuencias

- Una pantalla por funcionalidad, acomodada con media queries; en la computadora, las mismas
  pantallas más anchas, sin trabajo extra.
- Una vista nueva se escribe leyendo los modelos, el contrato y los `screens.md`.
