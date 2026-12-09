// Lo que hace el contenedor con cada imagen o PDF (ADR-011): la foto derecha, sin datos y de hasta
// 2.576 px; la copia chica en grises de 24 KB o menos; las páginas de un PDF; y lo que no se abre.
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { copy, lockLoaders, normalize, pdfInfo, pdfPages, Unreadable } from './jobs.ts';
import { sniff } from './sniff.ts';
import { blankPdf, claimsHuge, noise, plain, sideways } from './testing.ts';

const sizeOf = async (bytes: Uint8Array) => {
  const { width, height, format, exif, channels } = await sharp(bytes).metadata();
  return { width, height, format, exif, channels };
};

describe('normalize', () => {
  it('gira la foto según cómo se sacó y le saca los datos del celular', async () => {
    const made = await normalize(await sideways());
    expect(await sizeOf(made)).toMatchObject({ width: 300, height: 400, format: 'jpeg' });
    expect((await sizeOf(made)).exif).toBeUndefined();
  });

  it('achica a 2.576 px de lado y no agranda una más chica', async () => {
    const big = await plain(3472, 4624).png().toBuffer();
    expect(await sizeOf(await normalize(big))).toMatchObject({ width: 1934, height: 2576 });
    const small = await plain(800, 600).webp().toBuffer();
    expect(await sizeOf(await normalize(small))).toMatchObject({ width: 800, height: 600 });
  });

  it('lo que no es JPEG, PNG ni WebP, o no es lo que dice ser, no se abre', async () => {
    const gif = await plain(10, 10).gif().toBuffer();
    const png = await plain(10, 10).png().toBuffer();
    const fake = new Uint8Array([0xff, 0xd8, 0xff, ...png.subarray(3)]);
    for (const bytes of [gif, fake, new TextEncoder().encode('hola')])
      await expect(normalize(bytes)).rejects.toBeInstanceOf(Unreadable);
  });

  it('una imagen cortada no se abre', async () => {
    const whole = await plain(400, 300).jpeg().toBuffer();
    const cut = whole.subarray(0, Math.floor(whole.byteLength / 2));
    await expect(normalize(cut)).rejects.toBeInstanceOf(Unreadable);
  });

  it('una imagen de más de 50 millones de píxeles no se abre', async () => {
    await expect(normalize(claimsHuge(7072))).rejects.toBeInstanceOf(Unreadable);
  });
});

describe('copy', () => {
  it('la copia chica: en grises, WebP, el lado corto en 560 px y 24 KB o menos', async () => {
    const photo = await normalize(await plain(1934, 2576).jpeg().toBuffer());
    const made = await copy(photo);
    expect(sniff(made)).toBe('webp');
    expect(await sizeOf(made)).toMatchObject({ width: 560, height: 746 });
    expect(made.byteLength).toBeLessThanOrEqual(24 * 1024);
    // WebP guarda siempre tres canales: en grises, los tres dicen lo mismo.
    const [red, green, blue] = (await sharp(made).stats()).channels.map(({ mean }) => mean);
    expect(Math.abs((red as number) - (green as number))).toBeLessThan(1);
    expect(Math.abs((green as number) - (blue as number))).toBeLessThan(1);
  });

  it('si ni la calidad más baja alcanza, la achica de a 10 %', async () => {
    const made = await copy(await noise(600, 800).jpeg({ quality: 95 }).toBuffer());
    expect(made.byteLength).toBeLessThanOrEqual(24 * 1024);
    expect((await sizeOf(made)).width).toBeLessThan(560);
  });

  it('lo que no se abre no tiene copia', async () => {
    await expect(copy(new TextEncoder().encode('hola'))).rejects.toBeInstanceOf(Unreadable);
  });
});

describe('los PDF', () => {
  it('cuenta las páginas y pasa cada una a JPEG de hasta 2.576 px', async () => {
    expect(await pdfInfo(blankPdf(3))).toEqual({ pageCount: 3 });
    const pages = await pdfPages(blankPdf(2));
    expect(Array.isArray(pages) && pages.length).toBe(2);
    for (const page of pages as Uint8Array[])
      expect(await sizeOf(page)).toMatchObject({ format: 'jpeg', height: 2576 });
  });

  it('uno de más de 20 páginas no se abre', async () => {
    expect(await pdfPages(blankPdf(21))).toBe('too-long');
  });

  it('lo que no es un PDF, o está roto, no se abre', async () => {
    await expect(pdfInfo(new TextEncoder().encode('hola'))).rejects.toBeInstanceOf(Unreadable);
    const broken = new TextEncoder().encode('%PDF-1.4\nnada');
    await expect(pdfInfo(broken)).rejects.toBeInstanceOf(Unreadable);
    await expect(pdfPages(broken)).rejects.toBeInstanceOf(Unreadable);
  });
});

describe('los lectores', () => {
  it('solo quedan abiertos los de JPEG, PNG y WebP', async () => {
    const tiff = await plain(10, 10).tiff().toBuffer();
    lockLoaders();
    await expect(sharp(tiff).metadata()).rejects.toThrow();
    expect((await sizeOf(await plain(10, 10).png().toBuffer())).format).toBe('png');
  });
});
