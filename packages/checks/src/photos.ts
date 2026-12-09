// Que ninguna foto de una carpeta lleve los datos internos de la cámara (modelo del celular,
// ubicación, fecha): en un JPEG, los segmentos APP1 (EXIF y XMP) y APP13 (IPTC); en un PNG, los
// bloques eXIf, tEXt, iTXt y zTXt; en un WebP, EXIF y XMP. Lo demás de la foto no se mira; la extensión, con mayúsculas o sin ellas.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listFiles } from './files.ts';

const jpegMetadata = new Set([0xe1, 0xed]);

// Recorre los segmentos del encabezado del JPEG hasta que empieza la imagen (SOS).
function jpegHasMetadata(bytes: Buffer): boolean {
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1] as number;
    if (marker === 0xda) return false;
    if (jpegMetadata.has(marker)) return true;
    at += 2 + bytes.readUInt16BE(at + 2);
  }
  return false;
}

const pngMetadata = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);

function pngHasMetadata(bytes: Buffer): boolean {
  for (let at = 8; at + 8 <= bytes.length; at += 12 + bytes.readUInt32BE(at)) {
    if (pngMetadata.has(bytes.toString('latin1', at + 4, at + 8))) return true;
  }
  return false;
}

const webpHasMetadata = (bytes: Buffer): boolean => /EXIF|XMP /.test(bytes.toString('latin1'));

const readers: Record<string, (bytes: Buffer) => boolean> = {
  '.jpg': jpegHasMetadata,
  '.jpeg': jpegHasMetadata,
  '.png': pngHasMetadata,
  '.webp': webpHasMetadata,
};

export function findPhotoMetadata(root: string, folder: string): string[] {
  if (!existsSync(join(root, folder))) return [];
  const readerOf = (path: string) => readers[path.slice(path.lastIndexOf('.')).toLowerCase()];
  return listFiles(root, folder, [''])
    .filter((path) => readerOf(path)?.(readFileSync(join(root, path))))
    .map(
      (path) => `${path}: lleva datos internos de la foto (EXIF, ubicación o modelo); sacáselos`,
    );
}
