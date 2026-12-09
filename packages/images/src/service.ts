// El contenedor `images` (ADR-011): un servicio HTTP chico, en una red interna a la que solo llega el
// servidor. Recibe la imagen o el PDF en el cuerpo, de a uno por vez y con pocos esperando (el
// siguiente se rechaza antes de recibirlo), y contesta en JSON con lo armado en base64. No sabe de
// qué son las imágenes.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Images } from './images.ts';

export type ServiceOptions = {
  // Lo que puede pesar lo que llega, y cuántos pueden esperar además del que se trabaja.
  maxBytes: number;
  waiting: number;
};

type Reply = { status: number; body: object };

const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const failed = (reason: string): Reply => ({ status: 422, body: { failed: reason } });

const routes: Record<string, (images: Images, input: Uint8Array) => Promise<Reply>> = {
  async '/normalize'(images, input) {
    const made = await images.normalize(input);
    return made === 'unreadable' ? failed(made) : { status: 200, body: { image: base64(made) } };
  },
  async '/copy'(images, input) {
    const made = await images.copy(input);
    return made === 'unreadable' ? failed(made) : { status: 200, body: { image: base64(made) } };
  },
  async '/pdf-info'(images, input) {
    const info = await images.pdfInfo(input);
    return info === 'unreadable' ? failed(info) : { status: 200, body: info };
  },
  async '/pdf-pages'(images, input) {
    const pages = await images.pdfPages(input);
    return typeof pages === 'string'
      ? failed(pages)
      : { status: 200, body: { pages: pages.map(base64) } };
  },
};

const answer = (res: ServerResponse, { status, body }: Reply) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

// Lo que llega, entero en memoria, cortado pasado el tope.
async function bodyOf(req: IncomingMessage, maxBytes: number): Promise<Uint8Array | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.byteLength;
    if (size > maxBytes) return undefined;
    chunks.push(chunk);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

// De a uno: cada trabajo espera que termine el anterior.
function oneAtATime() {
  let last: Promise<unknown> = Promise.resolve();
  let pending = 0;
  return {
    pending: () => pending,
    run<T>(work: () => Promise<T>): Promise<T> {
      pending++;
      const next = last.then(work).finally(() => pending--);
      last = next.catch(() => undefined);
      return next;
    },
  };
}

export function createImagesService(images: Images, options: ServiceOptions) {
  const queue = oneAtATime();
  return createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/health')
      return answer(res, { status: 200, body: {} });
    const route = req.method === 'POST' ? routes[String(req.url)] : undefined;
    if (!route) return answer(res, { status: 404, body: { failed: 'not-found' } });
    if (queue.pending() > options.waiting)
      return answer(res, { status: 503, body: { failed: 'busy' } });
    queue
      .run(async () => {
        const input = await bodyOf(req, options.maxBytes);
        return input ? route(images, input) : { status: 413, body: { failed: 'too-big' } };
      })
      .then(
        (reply) => answer(res, reply),
        () => answer(res, { status: 500, body: { failed: 'crashed' } }),
      );
  });
}
