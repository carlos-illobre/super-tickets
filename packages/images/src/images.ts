// Lo que el servidor le pide al contenedor `images` (ADR-011), sin saber dónde corre: en su
// contenedor (client.ts) o, en las pruebas, en el mismo proceso (local.ts). Lo que no se puede abrir
// es `unreadable`; si el contenedor no contesta, o contesta algo que no se le cree, es un error.
export type Images = {
  // Una foto de la cámara o de un mail, a JPEG nuevo de hasta 2.576 px de lado, sin datos.
  normalize(photo: Uint8Array): Promise<Uint8Array | 'unreadable'>;
  // La copia chica de una imagen: en grises, WebP, 24 KB o menos.
  copy(image: Uint8Array): Promise<Uint8Array | 'unreadable'>;
  // Cuántas páginas tiene un PDF, sin abrirlas.
  pdfInfo(pdf: Uint8Array): Promise<{ pageCount: number } | 'unreadable'>;
  // Las páginas de un PDF como JPEG; uno de más de 20 páginas no se abre.
  pdfPages(pdf: Uint8Array): Promise<Uint8Array[] | 'unreadable' | 'too-long'>;
};

export class ImagesUnavailable extends Error {
  constructor(reason: string) {
    super(`El contenedor de las imágenes no anda: ${reason}`);
  }
}
