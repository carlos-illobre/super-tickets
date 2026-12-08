# ADR-005: La aplicación: Preact, Vite, PWA y la vista aparte

**Estado:** aceptado. Toma los ADR-002, ADR-013 y ADR-019 de Ferrebress.

## Contexto

Una sola aplicación web instalable, primero el celular, con datos móviles que se pagan
(constitución, III). La vista es intercambiable: toda la lógica y el estado de una pantalla fuera de
los componentes (XII). La maqueta aprobada es la 2, en un solo archivo HTML.

## Opciones

| Para | Opción | A favor | En contra |
|---|---|---|---|
| Pantallas | **Preact** | La forma de React en unos 4 KB en vez de unos 60 KB: menos datos móviles en cada versión; la misma que Ferrebress, así `packages/app-kit` sirve a los dos | Menos bibliotecas propias (las de React andan con `preact/compat`) |
| | React (como Cocinadas) | El más usado | Más peso; `app-kit` tendría que servir a dos bibliotecas |
| | Sin biblioteca | Lo más liviano | Hay que inventar cómo actualizar la pantalla |
| Armado | **Vite** | Rápido; parte el código por módulo y lo baja recién al abrirlo | — |
| Instalable | **PWA con `vite-plugin-pwa`** | Se instala sin tienda; la versión nueva se toma al abrir de nuevo (00 · R1.5) | — |
| Estilos | **CSS común con variables y `@layer`** | Los tokens de la maqueta 2 pasan tal cual; cambiar la estética es tocar CSS | Cuidar los nombres de clase |
| Piezas | **Propias**, copiadas de la maqueta 2 | Tienen el aspecto aprobado | Las difíciles (hojas que suben, zoom) se hacen siguiendo las guías WAI-ARIA |

## Decisión

- **Preact con hooks, Vite, PWA, CSS común y piezas propias.**
- **La vista aparte** (el ADR-019 de Ferrebress, sin las capas del teclado): cada módulo de
  `src/app/modules/` tiene el modelo de cada pantalla (`use<Screen>.ts`), un hook que devuelve los
  datos listos para mostrar y las acciones con nombre; `src/app/views/standard/` los dibuja. Los
  modelos no importan vistas, ni JSX, ni CSS; una vista solo importa `model.ts` de los módulos y
  `platform/view/` de la plataforma. Lo controla dependency-cruiser y el control de `views` de
  `packages/checks`.
- **El contrato de la vista** (`src/app/platform/view/`): los avisos se piden con `notify(…)` y la
  vista los dibuja; los textos salen de los `texts.ts` de los módulos; cada control tiene su rol y su
  nombre accesible, que usan las pruebas.
- **Las pruebas de los escenarios** usan un conductor por pantalla (`kit`) que busca por rol y texto:
  una vista nueva se prueba con las mismas pruebas.
- **El service worker** guarda solo el armazón de la aplicación (HTML, JS, CSS, íconos), para abrir
  rápido y para mostrar «Hace falta conexión para entrar» sin red (01 · R2.5). Nunca guarda
  respuestas de `/api`. La versión nueva espera a que la aplicación se cierre (sin `skipWaiting`).
- **Lo último que se vio** (00 · R3.2) vive en la memoria de la pestaña, por pantalla, con la hora en
  que llegó; al perder la conexión, la pantalla lo muestra con «Sin conexión · Última actualización:
  …» y apaga lo que cambia datos. Al volver la conexión (`online`), se pide de nuevo la pantalla a la
  vista. No hay sondeo.
- **El peso del arranque** (lo que se baja para ver la pantalla de entrar) tiene un tope de 60 KB
  comprimidos, controlado en `pnpm check`. Cada módulo se baja recién al abrirlo.

## Consecuencias

- Una pantalla por funcionalidad, acomodada con media queries; en la computadora, las mismas
  pantallas más anchas, sin trabajo extra.
- Una vista nueva se escribe leyendo los modelos, el contrato y los `screens.md`.
