# @carlos-illobre/images

Abrir fotos y PDF que llegan de afuera **en un contenedor aislado**, para que el servidor nunca los
abra:

- `Images` (`images.ts`), lo que se le pide:
  - `normalize(photo)`: un JPEG nuevo, derecho según su orientación y sin los datos del archivo
    (ubicación, modelo del celular), con el lado más largo en 2.576 px como mucho.
  - `copy(image)`: la copia chica, en grises, WebP, con el lado más corto en 560 px como mucho y 24 KB
    o menos (baja la calidad y, si no alcanza, la achica de a 10 %). WebP guarda siempre tres canales:
    en grises, los tres son iguales.
  - `pdfInfo(pdf)`: cuántas páginas tiene, con `pdfinfo`, sin abrirlas.
  - `pdfPages(pdf)`: cada página como JPEG, con `pdftoppm` a 150 ppp y el lado más largo en 2.576
    px; uno de más de 20 páginas no se abre (`too-long`).
  - Lo que no se puede abrir vuelve `unreadable`. Si el contenedor no contesta, o contesta algo que
    no se le cree, es `ImagesUnavailable`.
- `createImagesClient({ url, timeMs })`: el que usa el servidor, por la red interna; mira lo que
  vuelve antes de creerle (el formato por sus primeros bytes, el peso, la cantidad de páginas).
- `@carlos-illobre/images/local`: `localImages()`, los mismos trabajos en el mismo proceso, para las
  pruebas.
- `src/worker-entry.ts`: la entrada del contenedor (`deploy/images.Dockerfile`). Lee sus topes del
  entorno, sin valores por omisión: `IMAGES_PORT`, `IMAGES_MAX_BYTES` y `IMAGES_WAITING` (cuántos
  esperan además del que se trabaja; el siguiente se rechaza antes de recibirlo).

sharp abre solo JPEG, PNG y WebP (los demás lectores de libvips quedan bloqueados), con tope de 50
millones de píxeles y de 30 segundos; poppler, con tope de 30 segundos. Los topes están en
`limits.ts`.

## De dónde sale

De Ferrebress (`src/server/platform/images/`): el contenedor aparte sin red, sin `.env` y de solo
lectura, los lectores bloqueados, el tope de píxeles, la calidad que baja hasta entrar en el peso y
el cliente que no le cree a lo que vuelve. Cambia que tiene su propia imagen, sin el código del
servidor, que atiende de a uno sin un grupo de procesos, y que suma los PDF con poppler. Ferrebress
puede usarlo para las fotos de sus artículos.
