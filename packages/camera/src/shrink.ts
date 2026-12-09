// Achicar una foto antes de mandarla: dibujarla de nuevo en JPEG con el lado más largo pedido (una
// más chica no se agranda). Dibujarla de nuevo no copia nada del archivo: ni la ubicación ni el
// modelo del celular. Abrir y dibujar lo hace el navegador (device.ts): esto solo decide.
export type Size = { width: number; height: number };

// Una foto abierta: sus medidas ya derechas, cómo dibujarla en JPEG y cómo soltarla.
export type Opened = Size & {
  encode(width: number, height: number, quality: number): Promise<Blob | null>;
  close(): void;
};
export type Opener = (photo: Blob) => Promise<Opened | undefined>;

export function targetSize({ width, height }: Size, maxSide: number): Size {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

// La foto achicada en JPEG, o nada si el navegador no la pudo abrir ni dibujar.
export async function shrinkPhoto(
  photo: Blob,
  { maxSide, quality }: { maxSide: number; quality: number },
  open: Opener,
): Promise<Uint8Array | undefined> {
  const opened = await open(photo);
  if (!opened) return undefined;
  try {
    const { width, height } = targetSize(opened, maxSide);
    const jpeg = await opened.encode(width, height, quality);
    return jpeg ? new Uint8Array(await jpeg.arrayBuffer()) : undefined;
  } finally {
    opened.close();
  }
}
