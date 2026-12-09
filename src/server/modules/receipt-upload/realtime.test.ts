// El avance de la lectura por el canal en tiempo real (03 · R2.9, E43; ADR-017): cada ticket que
// cambia llega con su estado y sus pasos; el que se descarta, como quitado. Sin sesión no se abre.
import { describe, expect, it, vi } from 'vitest';
import { diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo, uploadServer } from '../../testing/upload.ts';

// Lee los eventos del canal a medida que llegan.
async function listen(upload: Awaited<ReturnType<typeof uploadServer>>) {
  const response = await upload.server.request('/api/realtime?topics=receipt-upload', {
    headers: { Cookie: upload.cookie },
  });
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const events: { type: string; data: unknown }[] = [];
  void (async () => {
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += new TextDecoder().decode(value);
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() as string;
      for (const block of blocks) {
        const [event = '', data = ''] = block.split('\n');
        events.push({ type: event.slice(7), data: JSON.parse(data.slice(6)) });
      }
    }
  })();
  return { events, stop: () => reader.cancel() };
}

const states = (events: { type: string; data: unknown }[]) =>
  events.flatMap(({ type, data }) => {
    if (type !== 'receipt-upload') return [];
    const changed = data as {
      receipt?: { state: string; stepsDone: string[] };
      notice?: { summary: { storeName: string } };
    };
    if (changed.notice) return [`notice ${changed.notice.summary.storeName}`];
    return changed.receipt
      ? [`${changed.receipt.state} ${changed.receipt.stepsDone.join(',')}`.trim()]
      : ['removed'];
  });

describe('el canal en tiempo real', () => {
  it('receipt-upload-E43: los pasos llegan a medida que el lector los termina', async () => {
    const upload = await uploadServer();
    const channel = await listen(upload);
    upload.script.next(async (_input, { onStep }) => {
      onStep('store-and-date');
      onStep('lines-and-discounts');
      return { ok: true, transcript: unbalancedTranscript, costMicroUsd: 1, model: 'm' };
    });
    const id = await upload.reserve(1);
    await upload.sendPart(id, 1, await photo());
    await vi.waitFor(() =>
      expect(states(channel.events)).toEqual([
        'reading',
        'reading',
        'reading store-and-date',
        'reading store-and-date,lines-and-discounts',
        'reading store-and-date,lines-and-discounts,total-check',
        'to-review store-and-date,lines-and-discounts,total-check',
      ]),
    );
    expect(channel.events[0]?.type).toBe('hello');
    await upload.discard(id);
    await vi.waitFor(() => expect(states(channel.events).at(-1)).toBe('removed'));
    await channel.stop();
    await upload.server.close();
  });

  it('receipt-upload-E09: el ticket que se guarda solo llega como aviso y sale de los tickets en curso', async () => {
    const upload = await uploadServer();
    const channel = await listen(upload);
    upload.script.answer({ ok: true, transcript: diarcoTranscript, costMicroUsd: 1, model: 'm' });
    const id = await upload.reserve(1);
    await upload.sendPart(id, 1, await photo());
    await vi.waitFor(() =>
      expect(states(channel.events).slice(-2)).toEqual(['notice Diarco Barrio', 'removed']),
    );
    await channel.stop();
    await upload.server.close();
  });

  it('reintentar el envío también avisa', async () => {
    const upload = await uploadServer();
    const channel = await listen(upload);
    const id = await upload.reserve(1);
    await upload.retry(id);
    await vi.waitFor(() => expect(states(channel.events)).toEqual(['sending']));
    await channel.stop();
    await upload.server.close();
  });

  it('sin sesión no se abre', async () => {
    const upload = await uploadServer();
    const response = await upload.server.request('/api/realtime?topics=receipt-upload');
    expect(response.status).toBe(401);
    await upload.server.close();
  });
});
