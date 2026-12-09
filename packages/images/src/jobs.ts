// Lo que se hace con cada imagen o PDF (ADR-011), con sharp y poppler. Corre en el contenedor
// `images` (worker-entry.ts) y, en las pruebas, en el mismo proceso. sharp abre solo JPEG, PNG y
// WebP, con tope de píxeles, y devuelve siempre un archivo nuevo, sin los datos del original.
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { limits } from './limits.ts';
import { sniff } from './sniff.ts';

const run = promisify(execFile);
const loaders = [
  'VipsForeignLoadJpegBuffer',
  'VipsForeignLoadPngBuffer',
  'VipsForeignLoadWebpBuffer',
];

// Deja habilitados solo los tres lectores; se puede llamar más de una vez.
export function lockLoaders(): void {
  sharp.block({ operation: ['VipsForeignLoad'] });
  sharp.unblock({ operation: loaders });
}

export class Unreadable extends Error {}

// Abrir una imagen: solo si sus primeros bytes dicen JPEG, PNG o WebP, y sharp dice lo mismo.
async function opened(bytes: Uint8Array) {
  const kind = sniff(bytes);
  if (kind !== 'jpeg' && kind !== 'png' && kind !== 'webp') throw new Unreadable();
  const image = sharp(bytes, { limitInputPixels: limits.maxPixels, pages: 1 }).timeout({
    seconds: limits.imageTimeSeconds,
  });
  const format = await image.metadata().then(
    (metadata) => metadata.format,
    () => undefined,
  );
  if (format !== kind) throw new Unreadable();
  return image;
}

// `normalize`: un JPEG nuevo, derecho, de hasta 2.576 px de lado.
export async function normalize(bytes: Uint8Array): Promise<Uint8Array> {
  const image = await opened(bytes);
  const jpeg = await image
    .rotate()
    .resize(limits.side, limits.side, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: limits.jpegQuality })
    .toBuffer()
    .catch(() => {
      throw new Unreadable();
    });
  return new Uint8Array(jpeg);
}

type Gray = { data: Buffer; width: number; height: number };

const webpOf = async ({ data, width, height }: Gray, quality: number) =>
  sharp(data, { raw: { width, height, channels: 1 } })
    .webp({ quality })
    .toBuffer();

const smaller = async ({ data, width, height }: Gray): Promise<Gray> => {
  const out = await sharp(data, { raw: { width, height, channels: 1 } })
    .resize(Math.max(1, Math.floor(width * 0.9)))
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: out.data, width: out.info.width, height: out.info.height };
};

// La calidad más alta, de a pasos, que pesa 24 KB o menos; si ni la mínima alcanza, nada.
async function lightest(gray: Gray): Promise<Buffer | undefined> {
  const { start, step, min } = limits.copyQuality;
  for (let quality = start; quality >= min; quality -= step) {
    const webp = await webpOf(gray, quality);
    if (webp.byteLength <= limits.copyMaxBytes) return webp;
  }
  return undefined;
}

// `copy`: la copia chica, en grises (se arma con un solo canal; WebP guarda tres iguales), con el lado más corto en 560 px como
// mucho, bajando la calidad hasta que pese 24 KB o menos y, si no alcanza, achicando de a 10 %.
export async function copy(bytes: Uint8Array): Promise<Uint8Array> {
  const image = await opened(bytes);
  const side = limits.copyShortSide;
  const out = await image
    .rotate()
    .resize(side, side, { fit: 'outside', withoutEnlargement: true })
    .toColourspace('b-w')
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  let gray: Gray = { data: out.data, width: out.info.width, height: out.info.height };
  // Cada vuelta la achica un 10 %: chica del todo, cualquier WebP entra en el peso.
  for (;;) {
    const webp = await lightest(gray);
    if (webp) return new Uint8Array(webp);
    gray = await smaller(gray);
  }
}

// Un PDF, en una carpeta temporal propia, para poppler; se borra al terminar.
async function withPdf<T>(bytes: Uint8Array, work: (dir: string, path: string) => Promise<T>) {
  if (sniff(bytes) !== 'pdf') throw new Unreadable();
  const dir = await mkdtemp(join(tmpdir(), 'pdf-'));
  try {
    const path = join(dir, 'in.pdf');
    await writeFile(path, bytes);
    return await work(dir, path);
  } catch {
    throw new Unreadable();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const options = { timeout: limits.pdfTimeMs, maxBuffer: 1024 * 1024 };

// Si pdfinfo no puede, o no dice cuántas páginas, el PDF no se abre (withPdf).
async function countPages(path: string): Promise<number> {
  const { stdout } = await run('pdfinfo', [path], options);
  return Number((/^Pages:\s+(\d+)$/m.exec(stdout) as RegExpExecArray)[1]);
}

// `pdf-info`: cuántas páginas tiene, sin abrirlas.
export const pdfInfo = (bytes: Uint8Array): Promise<{ pageCount: number }> =>
  withPdf(bytes, async (_, path) => ({ pageCount: await countPages(path) }));

// `pdf-pages`: cada página como JPEG, a 150 ppp con el lado más largo en 2.576 px como mucho. Uno de
// más de 20 páginas no se abre.
export const pdfPages = (bytes: Uint8Array): Promise<Uint8Array[] | 'too-long'> =>
  withPdf(bytes, async (dir, path) => {
    if ((await countPages(path)) > limits.maxPdfPages) return 'too-long';
    const args = ['-jpeg', '-jpegopt', `quality=${limits.jpegQuality}`];
    const size = ['-r', String(limits.pdfDpi), '-scale-to', String(limits.side)];
    await run(
      'pdftoppm',
      [...args, ...size, '-l', String(limits.maxPdfPages), path, join(dir, 'page')],
      options,
    );
    const pages = (await readdir(dir)).filter((name) => name.startsWith('page')).sort();
    return Promise.all(pages.map(async (name) => new Uint8Array(await readFile(join(dir, name)))));
  });
