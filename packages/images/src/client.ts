// El servidor le pide al contenedor `images` (ADR-011) por la red interna y mira lo que vuelve antes
// de creerle: que sea del formato pedido y que no pase el tamaño ni el peso. Si no contesta a tiempo
// o contesta otra cosa, es `ImagesUnavailable`.
import * as z from 'zod/mini';
import { type Images, ImagesUnavailable } from './images.ts';
import { limits } from './limits.ts';
import { sniff } from './sniff.ts';

export type ClientOptions = { url: string; timeMs: number };

// Lo que pesa como mucho una foto normalizada o una página: lejos de lo que pesa una buena.
const maxImageBytes = 8 * 1024 * 1024;

const reply = z.object({
  failed: z.optional(z.string()),
  image: z.optional(z.string()),
  pageCount: z.optional(z.int().check(z.positive())),
  pages: z.optional(z.array(z.string()).check(z.maxLength(limits.maxPdfPages))),
});
type Reply = z.infer<typeof reply>;

const bytesOf = (text: string) => new Uint8Array(Buffer.from(text, 'base64'));

function checked(image: string | undefined, kind: 'jpeg' | 'webp', maxBytes: number) {
  const bytes = bytesOf(image ?? '');
  if (sniff(bytes) !== kind || bytes.byteLength > maxBytes)
    throw new ImagesUnavailable('otra cosa');
  return bytes;
}

export function createImagesClient({ url, timeMs }: ClientOptions): Images {
  async function ask(path: string, input: Uint8Array): Promise<Reply> {
    const response = await fetch(new URL(path, url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: input as BodyInit,
      signal: AbortSignal.timeout(timeMs),
    }).catch((error: unknown) => {
      throw new ImagesUnavailable(String(error));
    });
    const parsed = reply.safeParse(await response.json().catch(() => undefined));
    const ok = parsed.success && (response.ok || response.status === 422);
    if (!ok) throw new ImagesUnavailable(`contestó ${response.status}`);
    return parsed.data;
  }
  const unreadable = (answer: Reply) => answer.failed === 'unreadable';
  return {
    async normalize(photo) {
      const answer = await ask('/normalize', photo);
      return unreadable(answer) ? 'unreadable' : checked(answer.image, 'jpeg', maxImageBytes);
    },
    async copy(image) {
      const answer = await ask('/copy', image);
      return unreadable(answer) ? 'unreadable' : checked(answer.image, 'webp', limits.copyMaxBytes);
    },
    async pdfInfo(pdf) {
      const answer = await ask('/pdf-info', pdf);
      if (unreadable(answer)) return 'unreadable';
      if (!answer.pageCount) throw new ImagesUnavailable('sin páginas');
      return { pageCount: answer.pageCount };
    },
    async pdfPages(pdf) {
      const answer = await ask('/pdf-pages', pdf);
      if (unreadable(answer)) return 'unreadable';
      if (answer.failed === 'too-long') return 'too-long';
      return (answer.pages ?? []).map((page) => checked(page, 'jpeg', maxImageBytes));
    },
  };
}
