import { sseBody } from '@carlos-illobre/ai-extract/testing';
import { describe, expect, it } from 'vitest';
import type { ReaderStep, ReceiptInput } from '../../../modules/receipt-reader/index.ts';
import { diarcoTranscript } from '../../../testing/receipts.ts';
import { createClaudeReader, transcriptSchema } from './index.ts';
import { instruction } from './prompt.ts';

const model = 'claude-haiku-5-5';
const photos: ReceiptInput = {
  kind: 'images',
  images: [
    { bytes: new Uint8Array([1, 2]), mediaType: 'image/jpeg' },
    { bytes: new Uint8Array([3]), mediaType: 'image/jpeg' },
  ],
};

function api(respond: () => Response) {
  const bodies: Record<string, unknown>[] = [];
  const fetch: typeof globalThis.fetch = async (_input, init) => {
    bodies.push(JSON.parse(String(init?.body)));
    return respond();
  };
  return { fetch, bodies };
}

const answer =
  (json: unknown, stopReason: 'end_turn' | 'refusal' = 'end_turn') =>
  () =>
    new Response(
      sseBody({
        model,
        text: JSON.stringify(json, null, 1),
        chunk: 40,
        stopReason,
        usage: { input_tokens: 11_000, output_tokens: 2_000 },
        thinking: true,
      }),
      { headers: { 'content-type': 'text/event-stream' } },
    );

function read(fetch: typeof globalThis.fetch, input = photos, apiKey: string | undefined = 'k') {
  const steps: ReaderStep[] = [];
  const reader = createClaudeReader({ credentials: () => ({ apiKey, model }), fetch });
  const result = reader.read(input, {
    signal: new AbortController().signal,
    onStep: (s) => steps.push(s),
  });
  return { reader, steps, result };
}

describe('el lector con IA', () => {
  it('receipt-reader-E01: manda las fotos en orden con la instrucción y devuelve la transcripción, tildando los pasos', async () => {
    const { fetch, bodies } = api(answer(diarcoTranscript));
    const { reader, steps, result } = read(fetch);
    expect(reader).toMatchObject({ id: 'ai', reportsSteps: true });
    expect(await result).toEqual({
      ok: true,
      transcript: diarcoTranscript,
      costMicroUsd: 2100,
      model,
    });
    expect(steps).toEqual(['store-and-date', 'lines-and-discounts']);
    expect(bodies[0]).toMatchObject({
      model,
      max_tokens: 16_000,
      system: instruction,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: transcriptSchema } },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { data: 'AQI=' } },
            { type: 'image', source: { data: 'Aw==' } },
          ],
        },
      ],
    });
    expect(bodies[0]).not.toHaveProperty('fallbacks');
    expect(bodies[0]).not.toHaveProperty('thinking');
    expect(bodies[0]).not.toHaveProperty('temperature');
  });

  it('el esquema que se manda va cerrado y sin los topes de largo, que se controlan al validar', () => {
    const text = JSON.stringify(transcriptSchema);
    expect(text).not.toMatch(/maxLength|maxItems|\$schema/);
    expect(transcriptSchema).toMatchObject({ additionalProperties: false });
    expect(Object.keys(transcriptSchema.properties as object)).toEqual([
      'notAReceipt',
      'store',
      'branch',
      'date',
      'time',
      'receiptNumber',
      'lines',
      'footerDiscounts',
      'subtotal',
      'total',
      'unitCount',
    ]);
  });

  it('receipt-reader-E04: no se guarda nada de lo que el esquema no pide (el medio de pago, el IVA, el CAE)', async () => {
    expect(instruction).toContain('No transcribas el medio de pago, el IVA');
    const extra = { ...diarcoTranscript, paymentMethod: 'Mercado Pago', cae: '123' };
    const { fetch } = api(answer(extra));
    expect(await read(fetch).result).toEqual({
      ok: false,
      failure: { kind: 'invalid' },
      costMicroUsd: 2100,
      model,
    });
  });

  it('un texto de más de 200 caracteres es una lectura fallida', async () => {
    const long = { ...diarcoTranscript, receiptNumber: 'x'.repeat(201) };
    const { fetch } = api(answer(long));
    expect(await read(fetch).result).toMatchObject({ ok: false, failure: { kind: 'invalid' } });
  });

  it('manda un PDF como documento y el texto de un mail como texto', async () => {
    const { fetch, bodies } = api(answer(diarcoTranscript));
    await read(fetch, { kind: 'pdf', bytes: new Uint8Array([4]), pageCount: 1 }).result;
    await read(fetch, { kind: 'text', text: 'Total $ 10' }).result;
    expect(bodies.map((body) => (body.messages as { content: unknown }[])[0]?.content)).toEqual([
      [
        {
          type: 'document',
          source: { type: 'base64', media_type: 'application/pdf', data: 'BA==' },
        },
      ],
      [{ type: 'text', text: 'Total $ 10' }],
    ]);
  });

  it.each([
    [402, 'billing_error', 'no-credit'],
    [401, 'authentication_error', 'no-key'],
    [400, 'invalid_request_error', 'invalid'],
  ])('un error %i (%s) es «%s»', async (status, type, kind) => {
    const { fetch } = api(() =>
      Response.json({ type: 'error', error: { type, message: 'x' } }, { status }),
    );
    expect(await read(fetch).result).toEqual({
      ok: false,
      failure: { kind },
      costMicroUsd: 0,
      model,
    });
  });

  it('un rechazo del modelo es «refused»', async () => {
    const { fetch } = api(answer({}, 'refusal'));
    expect(await read(fetch).result).toMatchObject({ ok: false, failure: { kind: 'refused' } });
  });

  it('receipt-reader-R7.3: sin clave falla sin salir a la red', async () => {
    const { fetch, bodies } = api(answer(diarcoTranscript));
    expect(await read(fetch, photos, '').result).toMatchObject({
      ok: false,
      failure: { kind: 'no-key' },
    });
    expect(bodies).toEqual([]);
  });

  it('sin modelo o con uno sin precio conocido, falla como sin clave, sin salir a la red', async () => {
    const { fetch, bodies } = api(answer(diarcoTranscript));
    const signal = new AbortController().signal;
    const readWith = (model: string | undefined) =>
      createClaudeReader({ credentials: () => ({ apiKey: 'k', model }), fetch }).read(photos, {
        signal,
        onStep: () => undefined,
      });
    expect(await readWith(undefined)).toEqual({
      ok: false,
      failure: { kind: 'no-key' },
      costMicroUsd: 0,
      model: '',
    });
    expect(await readWith('claude-otro')).toMatchObject({ failure: { kind: 'no-key' } });
    expect(bodies).toEqual([]);
  });

  it('settings-E16: pide la clave y el modelo al empezar cada lectura', async () => {
    const { fetch, bodies } = api(answer(diarcoTranscript));
    const credentials = { apiKey: 'vieja', model: 'claude-haiku-5-5' };
    const reader = createClaudeReader({ credentials: () => credentials, fetch });
    const options = { signal: new AbortController().signal, onStep: () => undefined };
    await reader.read(photos, options);
    credentials.model = 'claude-sonnet-5-5';
    await reader.read(photos, options);
    expect(bodies.map(({ model }) => model)).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-5']);
  });
});
