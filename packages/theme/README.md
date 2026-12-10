# @carlos-illobre/theme

El tema claro u oscuro de una aplicación web:

- `bootTheme(options)` / `bootScript(options)`: lo que corre antes de pintar, como un archivo aparte
  (sin JavaScript en línea, para una política de contenido estricta). Pone el atributo del tema en
  `<html>` y el color de la barra del sistema: el elegido si hay uno guardado; si no, el del sistema.
- `createThemeStore(options)`: el tema actual, elegir uno (queda guardado en el dispositivo) y
  avisar a quien escucha. Mientras no se elige, sigue al sistema.

La clave de `localStorage`, el atributo (por ejemplo `data-theme`) y los colores de la barra son
parámetros. Funciona con cualquier selector; Super Tickets usa
[`selector-nocturno`](https://github.com/carlos-illobre/selector-nocturno).

## De dónde sale

Nuevo: la idea del tema claro y oscuro con el selector es de Cocinadas y de las maquetas de Super Tickets. Ferrebress no tiene tema oscuro;
puede sumarlo con este paquete.
