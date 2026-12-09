// Mandar fotos, un PDF o un texto a la IA de Anthropic con un esquema de salida y devolver el JSON
// que contestó, con su costo (ADR-010). Con el flujo abierto, para avisar cada clave de primer nivel
// la primera vez que aparece. Sin `temperature` ni `thinking`: el pensamiento queda en lo que el
// modelo hace por omisión y la profundidad se elige con `effort`.
import Anthropic from '@anthropic-ai/sdk';
import type { BetaMessage, BetaUsage } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { type Iteration, type PriceTable, responseCost } from './cost.ts';
import { type ExtractFailure, failureOf } from './failures.ts';
import { createKeyWatcher } from './keys.ts';

export type Part =
  | { kind: 'jpeg'; bytes: Uint8Array }
  | { kind: 'pdf'; bytes: Uint8Array }
  | { kind: 'text'; text: string };

export type ExtractorOptions = {
  /** Sin clave, cada pedido falla como `no-key` sin salir a la red. */
  apiKey: string | undefined;
  model: string;
  prices: PriceTable;
  maxTokens: number;
  effort: 'low' | 'medium' | 'high' | 'xhigh' | 'max';
  /** Los reintentos del SDK ante 408, 429, 5xx o la red caída. */
  maxRetries: number;
  /** Para grabar o repetir respuestas en las pruebas (recordings.ts). */
  fetch?: typeof globalThis.fetch;
};

export type ExtractRequest = {
  /** La instrucción fija. Lo que se lee va en `parts`, nunca acá. */
  system: string;
  parts: readonly Part[];
  /** El esquema JSON de la respuesta, con los objetos cerrados. */
  schema: Record<string, unknown>;
  signal: AbortSignal;
  onKey: (key: string) => void;
};

export type Extraction =
  | { ok: true; json: unknown; costMicroUsd: number; model: string }
  | { ok: false; failure: ExtractFailure; costMicroUsd: number };

export type Extractor = { extract(request: ExtractRequest): Promise<Extraction> };

/** La cabecera beta del respaldo del lado del servidor, para los modelos que lo aceptan. */
export const fallbackBeta = 'server-side-fallback-2026-07-01';

export function createExtractor(options: ExtractorOptions): Extractor {
  if (options.prices[options.model] === undefined) {
    throw new Error(
      `No hay precio para el modelo ${options.model}: agregalo a la tabla de precios`,
    );
  }
  const apiKey = options.apiKey ?? '';
  if (apiKey === '')
    return { extract: async () => ({ ok: false, failure: 'no-key', costMicroUsd: 0 }) };
  // La dirección va fija: una variable del entorno (ANTHROPIC_BASE_URL) no puede mandar la clave a
  // otro lado.
  const client = new Anthropic({
    apiKey,
    baseURL: 'https://api.anthropic.com',
    maxRetries: options.maxRetries,
    ...(options.fetch === undefined ? {} : { fetch: options.fetch }),
  });
  return { extract: (request) => extract(client, options, request) };
}

async function extract(
  client: Anthropic,
  options: ExtractorOptions,
  request: ExtractRequest,
): Promise<Extraction> {
  const watcher = createKeyWatcher(request.onKey);
  const stream = client.beta.messages.stream(params(options, request), { signal: request.signal });
  let snapshot: BetaMessage | undefined;
  stream.on('streamEvent', (_event, current) => {
    snapshot = current;
  });
  stream.on('text', (delta) => watcher.push(delta));
  try {
    return answer(await stream.finalMessage(), options);
  } catch (error) {
    const failure = failureOf(error, request.signal.aborted);
    const costMicroUsd = snapshot === undefined ? 0 : costOf(snapshot, options);
    return { ok: false, failure, costMicroUsd };
  }
}

function params(options: ExtractorOptions, request: ExtractRequest) {
  const fallbacks = options.prices[options.model]?.fallbacks === true;
  return {
    model: options.model,
    max_tokens: options.maxTokens,
    system: request.system,
    messages: [{ role: 'user' as const, content: request.parts.map(block) }],
    output_config: {
      effort: options.effort,
      format: { type: 'json_schema' as const, schema: request.schema },
    },
    ...(fallbacks ? { betas: [fallbackBeta], fallbacks: 'default' as const } : {}),
  };
}

function block(part: Part) {
  if (part.kind === 'text') return { type: 'text' as const, text: part.text };
  const data = Buffer.from(part.bytes).toString('base64');
  if (part.kind === 'pdf') {
    return {
      type: 'document' as const,
      source: { type: 'base64' as const, media_type: 'application/pdf' as const, data },
    };
  }
  return {
    type: 'image' as const,
    source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data },
  };
}

function answer(message: BetaMessage, options: ExtractorOptions): Extraction {
  const costMicroUsd = costOf(message, options);
  if (message.stop_reason === 'refusal') return { ok: false, failure: 'refused', costMicroUsd };
  const text = message.content.map((part) => (part.type === 'text' ? part.text : '')).join('');
  if (message.stop_reason !== 'end_turn') {
    return { ok: false, failure: 'invalid-response', costMicroUsd };
  }
  try {
    return { ok: true, json: JSON.parse(text), costMicroUsd, model: message.model };
  } catch {
    return { ok: false, failure: 'invalid-response', costMicroUsd };
  }
}

function costOf(message: BetaMessage, options: ExtractorOptions): number {
  const usage: BetaUsage = message.usage;
  const iterations: Iteration[] | null =
    usage.iterations?.map((entry) => ({
      ...entry,
      model: ('model' in entry ? entry.model : null) ?? options.model,
    })) ?? null;
  return responseCost(usage, iterations, message.model, options.prices);
}
