// Los topes de las imágenes y los PDF (ADR-011): iguales en el contenedor y en las pruebas.
export const limits = {
  // La foto que se guarda mientras el ticket está en curso y que se manda a la IA: hasta 2.576 px
  // de lado, en JPEG.
  side: 2576,
  jpegQuality: 85,
  // Una imagen de más píxeles no se abre.
  maxPixels: 50_000_000,
  // Lo que tarda como mucho sharp con una imagen.
  imageTimeSeconds: 30,
  // La copia chica: en grises, WebP, el lado más corto en 560 px como mucho y 24 KB o menos.
  copyShortSide: 560,
  copyMaxBytes: 24 * 1024,
  copyQuality: { start: 60, step: 8, min: 20 },
  // Un PDF de más páginas no se abre; cada página, a 150 ppp con el lado más largo en 2.576 px.
  maxPdfPages: 20,
  pdfDpi: 150,
  // Lo que tarda como mucho poppler con un PDF.
  pdfTimeMs: 30_000,
};
