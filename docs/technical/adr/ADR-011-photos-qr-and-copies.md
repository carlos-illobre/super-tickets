# ADR-011: Las fotos: la cámara, el QR fiscal, achicarlas y la copia chica

**Estado:** aceptado. Toma el lector de códigos de Ferrebress (`platform/camera/`), su achique en el
celular (`platform/images/`) y su contenedor de imágenes (su ADR-023).

## Contexto

- El ticket se saca con la cámara de la aplicación, no de la galería, en las partes que hagan falta
  (03 · R1).
- El QR fiscal se lee **sin mandarlo a nadie** (02 · R2.1) y, si se lee, el repetido se reconoce
  antes de pagar la lectura (02 · R2.4; 03 · R5.2).
- Las fotos se mandan achicadas, lo justo para que se lean bien, y sin los datos que les agrega el
  celular (03 · R1.5). La foto original no se guarda: queda una copia muy chica en blanco y negro,
  unos 5 MB por año (constitución, V; 03 · R6).
- Un mail puede traer imágenes o un PDF (03 · R3.3), que también necesitan su copia.
- Abrir una imagen que llega de afuera es de lo más atacado que hay (el ADR-023 de Ferrebress).

## Decisión

### En el celular (`packages/camera`)

1. **La cámara** se abre con `getUserMedia` (la trasera, la mayor resolución que dé). La foto se saca
   del video en su tamaño completo con `ImageCapture.takePhoto()` donde existe y, si no, dibujando el
   cuadro en un canvas.
2. **El QR se busca en cada foto entera, antes de achicarla** (el QR es chico y se pierde al
   achicar): `BarcodeDetector` del navegador con el formato `qr_code` (viene en Chrome de Android) y,
   donde falta (Safari), ZXing, que se baja recién entonces. Se lee el texto del QR y se interpreta con
   `src/shared/fiscal-qr/`: el QR fiscal es una dirección de la AFIP con un JSON en base64 que trae
   la fecha, el CUIT, el punto de venta, el tipo y número de comprobante y el importe. De ahí salen
   el CUIT, la fecha, el número («02809-00202637», con el punto de venta en 5 dígitos y el número en
   8) y el total. Un QR que no es fiscal, o no se entiende, se ignora (02 · R2.3).
3. **Se achica** dibujándola de nuevo en un canvas como JPEG (calidad 0,85) con el lado más largo de
   **2.576 px**, el máximo que la IA usa sin achicar por su cuenta. Dibujarla de nuevo no copia nada
   del archivo: ni la ubicación ni el modelo del celular. Queda en unos 400 a 700 KB por parte.
4. **Se manda** cada parte como cuerpo crudo (`application/octet-stream`), con el texto del QR que se
   haya leído; el servidor vuelve a interpretar el QR y no le cree al celular más que el texto.

### En el servidor (`packages/images`, el contenedor `images`)

El servidor no abre ninguna imagen ni PDF: se los pasa al contenedor `images`, aislado como el de
Ferrebress (sin red hacia afuera, sin el `.env`, sin la base ni los archivos, disco de solo lectura,
sin privilegios, con tope de memoria, de procesador, de procesos y de tiempo). A diferencia de
Ferrebress, tiene su propia imagen, con sharp y poppler y sin el código del servidor (ADR-003).
Allí:

- **sharp** abre solo JPEG, PNG y WebP (los demás lectores de libvips bloqueados), con tope de 50
  millones de píxeles, gira según la orientación y devuelve siempre un archivo nuevo, sin los datos
  del original.
- **poppler** (`pdftoppm`, del paquete de Alpine) pasa cada página de un PDF a imagen, a 150 ppp
  pero con el lado más largo en 2.576 px como mucho (`-scale-to`), así una página armada de un
  tamaño absurdo no se convierte en una imagen gigante; con tope de 20 páginas y de 30 segundos.
  Antes, `pdfinfo` cuenta las páginas: un PDF de más de 20 no se abre.
- Tres trabajos:
  - `normalize`: una foto de la cámara o de un mail, a JPEG nuevo de hasta 2.576 px de lado, sin
    datos. Es lo que se guarda mientras el ticket está en curso y lo que se manda a la IA. A la IA
    los PDF van enteros, como documento: la IA lee el texto y la imagen de cada página.
  - `pdf-pages`: las páginas de un PDF, como imágenes, para la revisión y para la copia.
  - `copy`: **la copia chica**: en grises (un solo canal), WebP, con el lado más corto en 560 px como
    mucho, bajando la calidad de a poco hasta que pese **24 KB o menos** (y, si no alcanza, achicando
    de a 10 %). Con unas 240 partes por año, son unos 5 MB, lo que pide la constitución. Es apenas
    legible a propósito.
- El servidor mira lo que vuelve antes de creerle (que empiece como el formato pedido, que no pase el
  tamaño ni el peso), como en Ferrebress.

### Dónde se guarda

- **Mientras el ticket está en curso:** las partes normalizadas, en el almacén de archivos por
  contenido (`FILES_PATH`), para leer, reintentar y mostrarlas con zoom en la revisión (03 · R4.2).
- **Al guardar la compra:** se arman las copias (una por foto o página, en orden; si el ticket vino en
  el texto de un mail, la copia es ese texto, 03 · R6.2) y se guardan en la base, en
  `purchases.receipt_copies`, en la misma transacción que la compra. Después se borran las partes del
  almacén (03 · R6.1).
- **Al descartar:** se borran las partes. **Al borrar o reemplazar la compra:** sus copias se borran
  con ella (03 · R6.3).

## Opciones descartadas

- **Leer el QR en el servidor:** también es «sin mandarlo a nadie», pero con la foto ya achicada el QR
  puede no leerse; y leerlo antes de mandar permite avisar del repetido sin pagar.
- **Mandar la foto entera desde el celular:** 3 MB por parte en datos móviles, sin mejorar la lectura
  (la IA la achica igual a 2.576 px).
- **Armar la copia chica en el celular:** ahorra un paso en el servidor, pero los tickets del mail
  (PDF) no pasan por el celular, y habría dos caminos para lo mismo.
- **Guardar las copias en el almacén de archivos:** habría que coordinar el borrado con la base y
  sumarlas aparte a las copias de seguridad; en la base, unos 5 MB por año, van juntas.
- **pdf.js en Node, o MuPDF:** pdf.js necesita un canvas nativo; MuPDF tiene licencia AGPL. poppler es
  un programa aparte, dentro del contenedor aislado.

## Consecuencias

- `BarcodeDetector` no existe en Safari del iPhone: ahí el QR se lee con ZXing, más lento (unos
  cientos de milisegundos por foto).
- Si la copia de 24 KB resulta ilegible del todo para mirar un dato dudoso, se sube el tope: es un
  número del diseño, no una regla.
