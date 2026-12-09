import { describe, expect, it } from 'vitest';
import type { ModelPrice } from './cost.ts';
import { createExtractor, type ExtractorOptions, type ExtractRequest } from './extractor.ts';
import { messageStart, type Reply, sseBody } from './testing.ts';

const rates = { input: 100_000, output: 500_000, cacheWrite: 125_000, cacheRead: 10_000 };
const small: ModelPrice = { rates, longPrompt: null, fallbacks: false };
const big: ModelPrice = {
  rates: { input: 4_000_000, output: 20_000_000, cacheWrite: 5_000_000, cacheRead: 200_000 },
  longPrompt: null,
  fallbacks: true,
};

type Sent = { url: string; body: Record<string, unknown>; headers: Headers };

function server(respond: (init: RequestInit) => Response | Promise<Response>) {
  const sent: Sent[] = [];
  const fetch: typeof globalThis.fetch = async (input, init) => {
    sent.push({
      url: String(input),
      body: JSON.parse(String(init?.body)),
      headers: new Headers(init?.headers),
    });
    return respond(init ?? {});
  };
  return { fetch, sent };
}

function stream(body: string) {
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
}

const reply: Reply = {
  model: 'small',
  text: '{"store": "Diarco", "lines": [{"name": "Cacao"}], "total": 77082.15}',
  chunk: 7,
  stopReason: 'end_turn',
  usage: { input_tokens: 11_000, output_tokens: 2_000 },
  thinking: true,
};

function options(fetch: typeof globalThis.fetch, model = 'small'): ExtractorOptions {
  return {
    apiKey: 'clave-de-prueba',
    model,
    prices: { small, big },
    maxTokens: 16_000,
    effort: 'low',
    maxRetries: 0,
    fetch,
  };
}

function request(keys: string[] = [], signal = new AbortController().signal): ExtractRequest {
  return {
    system: 'Transcribí el ticket.',
    parts: [
      { kind: 'jpeg', bytes: new Uint8Array([1, 2, 3]) },
      { kind: 'pdf', bytes: new Uint8Array([4]) },
      { kind: 'text', text: 'un mail' },
    ],
    schema: { type: 'object' },
    signal,
    onKey: (key) => keys.push(key),
  };
}

function apiError(status: number, type: string) {
  return Response.json({ type: 'error', error: { type, message: 'x' } }, { status });
}

describe('extraer con la IA', () => {
  it('devuelve el JSON, avisa cada clave a medida que llega y cobra lo usado', async () => {
    const { fetch, sent } = server(() => stream(sseBody(reply)));
    const keys: string[] = [];
    const result = await createExtractor(options(fetch)).extract(request(keys));
    expect(result).toEqual({
      ok: true,
      json: { store: 'Diarco', lines: [{ name: 'Cacao' }], total: 77082.15 },
      costMicroUsd: 1100 + 1000,
      model: 'small',
    });
    expect(keys).toEqual(['store', 'lines', 'total']);
    const [{ url, body, headers }] = sent as [Sent];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(body).toEqual({
      model: 'small',
      max_tokens: 16_000,
      system: 'Transcribí el ticket.',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'AQID' } },
            {
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: 'BA==' },
            },
            { type: 'text', text: 'un mail' },
          ],
        },
      ],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: { type: 'object' } } },
      stream: true,
    });
    expect(headers.get('anthropic-beta')).toBeNull();
    expect(headers.get('authorization')).toBe('Bearer clave-de-prueba');
  });

  it('con un modelo que lo acepta, pide el respaldo y cobra cada tramo con su modelo', async () => {
    const iterations = [
      { type: 'message', input_tokens: 1000, output_tokens: 0, model: null },
      { type: 'compaction', input_tokens: 1000, output_tokens: 0 },
      { type: 'fallback_message', input_tokens: 1000, output_tokens: 0, model: 'small' },
    ];
    const usage = { input_tokens: 1000, output_tokens: 0, iterations };
    const { fetch, sent } = server(() =>
      stream(sseBody({ ...reply, model: 'small', usage, thinking: false })),
    );
    const result = await createExtractor(options(fetch, 'big')).extract(request());
    expect(result).toMatchObject({ ok: true, costMicroUsd: 4000 + 4000 + 100, model: 'small' });
    expect(sent[0]?.body).toMatchObject({ fallbacks: 'default' });
    expect(sent[0]?.headers.get('anthropic-beta')).toBe('server-side-fallback-2026-07-01');
  });

  it('un rechazo es «refused» y cuesta lo usado', async () => {
    const { fetch } = server(() => stream(sseBody({ ...reply, text: '', stopReason: 'refusal' })));
    const result = await createExtractor(options(fetch)).extract(request());
    expect(result).toEqual({ ok: false, failure: 'refused', costMicroUsd: 2100 });
  });

  it('una respuesta cortada por el tope o que no es JSON es «invalid-response»', async () => {
    const cut = server(() => stream(sseBody({ ...reply, stopReason: 'max_tokens' })));
    expect(await createExtractor(options(cut.fetch)).extract(request())).toEqual({
      ok: false,
      failure: 'invalid-response',
      costMicroUsd: 2100,
    });
    const broken = server(() => stream(sseBody({ ...reply, text: '{"store": ' })));
    expect(await createExtractor(options(broken.fetch)).extract(request())).toMatchObject({
      failure: 'invalid-response',
    });
  });

  it.each([
    [402, 'billing_error', 'no-credit'],
    [401, 'authentication_error', 'no-key'],
    [403, 'permission_error', 'no-key'],
    [429, 'rate_limit_error', 'unavailable'],
    [408, 'timeout_error', 'unavailable'],
    [529, 'overloaded_error', 'unavailable'],
    [400, 'invalid_request_error', 'bad-request'],
  ])('un error %i es «%s» → %s, sin costo', async (status, type, failure) => {
    const { fetch } = server(() => apiError(status, type));
    const result = await createExtractor(options(fetch)).extract(request());
    expect(result).toEqual({ ok: false, failure, costMicroUsd: 0 });
  });

  it('sin red es «unavailable»', async () => {
    const { fetch } = server(() => {
      throw new TypeError('fetch failed');
    });
    expect(await createExtractor(options(fetch)).extract(request())).toMatchObject({
      failure: 'unavailable',
    });
  });

  it('cortado por la señal es «timeout» y cuesta lo que ya se usó', async () => {
    const controller = new AbortController();
    let pulls = 0;
    const { fetch } = server(
      () =>
        new Response(
          new ReadableStream({
            pull(sink) {
              pulls += 1;
              if (pulls === 1) sink.enqueue(new TextEncoder().encode(messageStart(reply)));
              else controller.abort();
            },
          }),
          { headers: { 'content-type': 'text/event-stream' } },
        ),
    );
    const result = await createExtractor(options(fetch)).extract(request([], controller.signal));
    expect(result).toEqual({ ok: false, failure: 'timeout', costMicroUsd: 1101 });
  });

  it('cortado antes de empezar no cuesta nada', async () => {
    const { fetch } = server(() => stream(sseBody(reply)));
    const result = await createExtractor(options(fetch)).extract(request([], AbortSignal.abort()));
    expect(result).toEqual({ ok: false, failure: 'timeout', costMicroUsd: 0 });
  });

  it('sin clave falla como «no-key» sin salir a la red', async () => {
    for (const apiKey of [undefined, '']) {
      const { fetch, sent } = server(() => stream(sseBody(reply)));
      const extractor = createExtractor({ ...options(fetch), apiKey });
      expect(await extractor.extract(request())).toEqual({
        ok: false,
        failure: 'no-key',
        costMicroUsd: 0,
      });
      expect(sent).toEqual([]);
    }
  });

  it('un modelo sin precio no arranca', () => {
    expect(() => createExtractor(options(globalThis.fetch, 'otro'))).toThrow(
      'No hay precio para el modelo otro',
    );
  });

  it('sin fetch propio usa el de la plataforma', () => {
    const { fetch: _, ...rest } = options(globalThis.fetch);
    expect(createExtractor(rest)).toHaveProperty('extract');
  });
});
