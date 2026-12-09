// El contenedor `images` y quien le pide (ADR-011): lo que contesta, lo que no se le cree y lo que
// pasa si no contesta.
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createImagesClient } from './client.ts';
import { type Images, ImagesUnavailable } from './images.ts';
import { localImages } from './local.ts';
import { createImagesService } from './service.ts';
import { sniff } from './sniff.ts';
import { blankPdf, noise, plain } from './testing.ts';

const servers: { close(): void }[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

async function serve(
  images: Images = localImages(),
  options = { maxBytes: 4_000_000, waiting: 2 },
) {
  const server = createImagesService(images, options);
  servers.push(server);
  server.listen(0);
  await once(server, 'listening');
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url, client: createImagesClient({ url, timeMs: 10_000 }) };
}

const jpeg = () => plain(800, 600).jpeg().toBuffer();

describe('el contenedor de las imágenes', () => {
  it('normaliza, arma la copia chica y lee los PDF', async () => {
    const { client } = await serve();
    const photo = await client.normalize(await jpeg());
    expect(sniff(photo as Uint8Array)).toBe('jpeg');
    expect(sniff((await client.copy(photo as Uint8Array)) as Uint8Array)).toBe('webp');
    expect(await client.pdfInfo(blankPdf(2))).toEqual({ pageCount: 2 });
    expect(((await client.pdfPages(blankPdf(2))) as Uint8Array[]).length).toBe(2);
    expect(await client.pdfPages(blankPdf(21))).toBe('too-long');
  });

  it('lo que no se puede abrir vuelve como tal', async () => {
    const { client } = await serve();
    const text = new TextEncoder().encode('hola');
    expect(await client.normalize(text)).toBe('unreadable');
    expect(await client.copy(text)).toBe('unreadable');
    expect(await client.pdfInfo(text)).toBe('unreadable');
    expect(await client.pdfPages(text)).toBe('unreadable');
  });

  it('contesta si está vivo, y no a lo que no conoce', async () => {
    const { url } = await serve();
    expect((await fetch(`${url}/health`)).status).toBe(200);
    expect((await fetch(`${url}/otra`, { method: 'POST' })).status).toBe(404);
    expect((await fetch(`${url}/normalize`)).status).toBe(404);
  });

  it('lo que pasa del tope no se recibe', async () => {
    const { client } = await serve(localImages(), { maxBytes: 10, waiting: 2 });
    await expect(client.normalize(await jpeg())).rejects.toBeInstanceOf(ImagesUnavailable);
  });

  it('de a uno: con la cola llena, el siguiente no entra', async () => {
    let finish = () => {};
    const slow: Images = {
      ...localImages(),
      normalize: () =>
        new Promise((done) => {
          finish = () => done('unreadable');
        }),
    };
    const { client } = await serve(slow, { maxBytes: 1000, waiting: 0 });
    const first = client.normalize(new Uint8Array([1]));
    await vi.waitFor(() => expect(finish).not.toBe(undefined));
    await new Promise((done) => setTimeout(done, 50));
    await expect(client.normalize(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    finish();
    expect(await first).toBe('unreadable');
  });

  it('si el trabajo se cae, contesta que se cayó', async () => {
    const broken: Images = {
      ...localImages(),
      copy: async () => Promise.reject(new Error('cayó')),
    };
    const { client } = await serve(broken);
    await expect(client.copy(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
  });
});

describe('lo que no se le cree', () => {
  const lying = (body: object, status = 200) =>
    vi.fn(async () => new Response(JSON.stringify(body), { status }));

  afterEach(() => vi.unstubAllGlobals());

  it('una imagen de otro formato, o una copia que pesa de más, es un error', async () => {
    const client = createImagesClient({ url: 'http://images', timeMs: 1000 });
    const webp = Buffer.from(await plain(10, 10).webp().toBuffer()).toString('base64');
    vi.stubGlobal('fetch', lying({ image: webp }));
    await expect(client.normalize(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    const heavy = Buffer.from(await noise(200, 200).webp({ lossless: true }).toBuffer());
    vi.stubGlobal('fetch', lying({ image: heavy.toString('base64') }));
    await expect(client.copy(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    vi.stubGlobal('fetch', lying({ image: webp }));
    expect(sniff((await client.copy(new Uint8Array([1]))) as Uint8Array)).toBe('webp');
  });

  it('una respuesta sin páginas, rota o que no llega es un error', async () => {
    const client = createImagesClient({ url: 'http://images', timeMs: 1000 });
    vi.stubGlobal('fetch', lying({}));
    await expect(client.pdfInfo(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    expect(await client.pdfPages(new Uint8Array([1]))).toEqual([]);
    await expect(client.normalize(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    vi.stubGlobal('fetch', lying({ failed: 'busy' }, 503));
    await expect(client.pdfInfo(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('no es json')),
    );
    await expect(client.pdfInfo(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('sin red'))),
    );
    await expect(client.pdfInfo(new Uint8Array([1]))).rejects.toBeInstanceOf(ImagesUnavailable);
  });
});
