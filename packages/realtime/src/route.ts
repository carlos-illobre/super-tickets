// Abrir el SSE de una pestaña con Hono: `GET …?topics=a&topics=b`, con los temas declarados; si pide
// uno que no existe, 400. El canal vive hasta que lo cierra la pestaña o el servidor. Lo primero que
// llega es `hello`, con el identificador del canal.
import type { Context } from 'hono';
import { streamSSE } from 'hono/streaming';
import type { Hub } from './hub.ts';

const maxTopics = 10;

export function openChannel(hub: Hub, c: Context, owner: string): Response | Promise<Response> {
  const asked = new Set(c.req.queries('topics') ?? []);
  if (asked.size === 0 || asked.size > maxTopics || ![...asked].every(hub.isTopic))
    return c.json({ error: 'bad-request' }, 400);
  return streamSSE(c, async (stream) => {
    const done = Promise.withResolvers<void>();
    const sink = { write: (text: string) => stream.write(text), close: () => done.resolve() };
    const channel = hub.open(owner, asked, sink);
    stream.onAbort(() => channel.close('client'));
    channel.send('hello', { channel: channel.id });
    await done.promise;
  });
}
