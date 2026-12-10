# ADR-014: El tema claro u oscuro y la paleta como tokens

**Estado:** aceptado.

## Contexto

La aplicación tiene tema claro y oscuro, con un selector de día y noche a la vista; la primera vez
toma el del sistema y después vale el elegido, guardado en ese dispositivo (00 · R1.6; 08 · R6.1). La
maqueta 3 usa el componente `<selector-nocturno>` de Carlos y la paleta del estilo de PancakeSwap,
escrita como variables de CSS por tema, con la letra Kanit (`docs/design/README.md`, «La maqueta 3»). La política de contenido no deja
correr código en línea en la página (`script-src 'self'`).

## Decisión

- **`selector-nocturno` como dependencia,** desde GitHub y fijado al commit
  `b0a390dfb9ec7af831e0708a54888fbcd5b472da` (licencia 0BSD), la primera versión que no usa estilos en línea y anda con `style-src 'self'`. Se carga con la vista (es un componente
  web: Preact lo usa como cualquier etiqueta); su evento `change` avisa al modelo.
- **`packages/theme`** hace lo que no es del negocio:
  - `theme-boot.js`, un archivo chico que el `index.html` carga **sin `defer`, en el `<head>`, antes
    de los estilos**: lee la elección guardada (`localStorage`, clave `super-tickets.theme`, que se pasa
    al armarlo) o, si no hay, `prefers-color-scheme`, y pone `data-theme="light"` o `"dark"` en
    `<html>`. Así nunca se pinta un instante con el tema equivocado, sin código en línea.
  - Un almacén chico (`createThemeStore`) con el tema actual, `choose(theme)` (lo guarda y lo aplica)
    y la suscripción, que el modelo del marco y el de Configuración usan: los dos selectores se mueven
    juntos (08 · E12). Cambiar `.noche` desde el código no dispara `change`, así no hay ciclos.
  - Mientras no se eligió nada, sigue los cambios del sistema.
- **La paleta como tokens:** `src/app/views/standard/styles/tokens.css` copia los valores de la
  maqueta 3 tal cual, con nombres en inglés por papel (`--bg`, `--surface`, `--surface-2`, `--line`,
  `--line-2`, `--ink`, `--ink-2`, `--ink-3`, `--accent-ink`, `--accent-soft`, `--teal-ink`,
  `--tertiary`, `--hero`, `--bar`, `--bar-selected`, `--ok`, `--ok-bg`, `--ok-line`, `--warn`,
  `--warn-bg`, `--warn-line`, `--danger`, `--danger-bg`, `--danger-button`, `--on-danger`, `--seg-on`,
  `--on-seg`, `--scrim`, `--shadow`, `--press`, `--press-soft`), en `:root, [data-theme='light']` y
  `[data-theme='dark']`, con `color-scheme` en cada uno; y los que no cambian con el tema (`--accent`,
  `--accent-2`, `--accent-deep`, `--on-accent`, `--violet`, `--green`, `--amber`, `--red`, `--blue`,
  `--focus`, las esquinas `--r`, `--r-btn` y `--r-sm`, y `--tab`). Las piezas y pantallas usan solo
  estos tokens; los botones son teclas, con el borde de abajo más grueso.
- **La letra Kanit** (400, 500 y 600, solo el juego latino, licencia OFL) la sirve la aplicación:
  los archivos van en `styles/fonts/` y `styles/fonts.css` los declara, así el armado les pone su
  huella, el service worker los guarda con el armazón y no se le pide nada a otro servidor
  (`default-src 'self'`). Los números también van en Kanit, alineados a la derecha; solo la
  descripción tal como viene en el ticket usa `ui-monospace`.
- **El color de la barra del sistema** (`<meta name="theme-color">`) se cambia con el tema.

## Opciones descartadas

- **Copiar el componente dentro del código,** como la maqueta: la aplicación real lo usa como
  dependencia, así una mejora de `selector-nocturno` llega con cambiar el commit.
- **El script en línea de la maqueta:** la política de contenido lo prohíbe; un hash en la política
  ataría la política al texto del script.
- **Tema en el servidor:** la regla lo guarda en el dispositivo.

## Consecuencias

- Los nombres de los atributos cambian respecto de la maqueta (`data-theme`, `light`, `dark` en lugar
  de `data-tema`, `claro`, `oscuro`): el código va en inglés. Los colores son los mismos.
