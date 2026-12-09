# @carlos-illobre/camera

La cámara de una aplicación web, para sacar fotos de un papel (un ticket, una factura):

- `createCamera({ device, maxSide, quality, qrMaxLength })`:
  - `start(video)`: prende la cámara de atrás en el video, con la mayor resolución que dé; devuelve
    el visor (`take()` saca la foto entera, `stop()` apaga la cámara) o `'denied'` si no hay cámara o
    no dan permiso.
  - `prepare(photo)`: busca el QR en la foto **entera** (el QR es chico y se pierde al achicar) y la
    achica en JPEG con el lado más largo en `maxSide`. Dibujarla de nuevo no copia nada del archivo:
    ni la ubicación ni el modelo del celular.
- `findQr(photo, maxLength)`: `BarcodeDetector` con `qr_code` y, donde falta (Safari), ZXing, que se
  baja recién entonces. Solo texto ASCII imprimible, hasta `maxLength`.
- `permissionHelp(userAgent, installed, appName)`: cómo dar permiso a la cámara en ese celular o
  navegador.
- `@carlos-illobre/camera/device`: `browserCamera`, lo único que habla con `getUserMedia`,
  `ImageCapture` y el canvas. Las pruebas lo cambian por uno de mentira.

No sabe de qué aplicación es: el tamaño, la calidad, el largo del QR y el nombre de la aplicación los
da quien la usa.

## De dónde sale

De Ferrebress (`src/app/platform/camera/` y `src/app/platform/images/`): la elección entre
`BarcodeDetector` y ZXing, el texto imprimible, el permiso según el navegador y el achique con un
canvas. Cambia que lee una foto entera en lugar de un cuadro del video cada 250 ms, y que saca la
foto en su tamaño completo con `ImageCapture`. Ferrebress puede usarlo para las fotos de los pedidos.
