import { describe, expect, it } from 'vitest';
import { createExtractor, type ExtractorOptions, type ExtractRequest } from './extractor.ts';
import {
  type Recording,
  recordingFetch,
  replayFetch,
  requestHash,
  requestText,
} from './recordings.ts';
import { sseBody } from './testing.ts';

const body = sseBody({
  model: 'small',
  text: '{"total": 1}',
  chunk: 100,
  stopReason: 'end_turn',
  usage: { input_tokens: 10, output_tokens: 10 },
  thinking: false,
});

function options(fetch: typeof globalThis.fetch): ExtractorOptions {
  return {
    apiKey: 'clave-de-prueba',
    model: 'small',
    prices: {
      small: {
        rates: { input: 100_000, output: 500_000, cacheWrite: 0, cacheRead: 0 },
        longPrompt: null,
        fallbacks: false,
      },
    },
    maxTokens: 100,
    effort: 'low',
    maxRetries: 0,
    fetch,
  };
}

function request(text: string): ExtractRequest {
  return {
    system: 'Leé.',
    parts: [{ kind: 'text', text }],
    schema: { type: 'object' },
    signal: new AbortController().signal,
    onKey: () => {},
  };
}

describe('las grabaciones', () => {
  it('graba la respuesta sin la clave y la repite sin red', async () => {
    const recordings: Recording[] = [];
    const real: typeof globalThis.fetch = async () =>
      new Response(body, { headers: { 'content-type': 'text/event-stream', 'request-id': 'r' } });
    const recorder = createExtractor(options(recordingFetch(real, (r) => recordings.push(r))));
    expect(await recorder.extract(request('ticket'))).toMatchObject({
      ok: true,
      json: { total: 1 },
    });
    expect(recordings).toEqual([
      {
        handMade: false,
        requestHash: expect.stringMatching(/^[0-9a-f]{64}$/),
        request: expect.objectContaining({ model: 'small', system: 'Leé.' }),
        response: { status: 200, contentType: 'text/event-stream', body },
      },
    ]);
    expect(JSON.stringify(recordings)).not.toContain('clave-de-prueba');

    const player = createExtractor(options(replayFetch(recordings)));
    expect(await player.extract(request('ticket'))).toMatchObject({ ok: true, json: { total: 1 } });
  });

  it('un pedido distinto no tiene grabación y vuelve como pedido rechazado', async () => {
    const player = createExtractor(options(replayFetch([])));
    expect(await player.extract(request('otro'))).toEqual({
      ok: false,
      failure: 'bad-request',
      costMicroUsd: 0,
    });
  });

  it('sin tipo de contenido ni cuerpo de texto', async () => {
    const recordings: Recording[] = [];
    const real: typeof globalThis.fetch = async () => new Response(null, { status: 202 });
    const fetch = recordingFetch(real, (r) => recordings.push(r));
    await fetch('https://x', { body: new Uint8Array([1]) });
    expect(recordings[0]).toMatchObject({
      requestHash: requestHash(''),
      response: { status: 202, contentType: '', body: '' },
    });
  });

  it('la huella no mira los archivos: otra foto del mismo pedido tiene la misma grabación', () => {
    const photo = (data: string) => ({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data },
    });
    const body = (...photos: string[]) =>
      JSON.stringify({ model: 'small', messages: [{ role: 'user', content: photos.map(photo) }] });
    expect(requestHash(body('AAAA'))).toBe(requestHash(body('BBBB')));
    expect(requestHash(body('AAAA'))).not.toBe(requestHash(body('AAAA', 'BBBB')));
    expect(JSON.stringify(requestText(body('AAAA')))).not.toContain('AAAA');
    expect(requestText('no es JSON')).toBe('no es JSON');
  });
});
