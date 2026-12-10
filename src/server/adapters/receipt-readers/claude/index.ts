// El lector con IA (ADR-010): manda el ticket a Claude con la instrucción fija y el esquema de la
// transcripción, tilda los pasos a medida que aparecen sus claves y devuelve la transcripción
// validada con el contrato. Solo main.ts (y el servidor de pruebas) lo conecta.
import { createExtractor, type ExtractFailure, type Part } from '@carlos-illobre/ai-extract';
import { type Transcript, transcript } from '@super-tickets/shared/contracts/receipt-reader';
import * as z from 'zod/mini';
import type {
  ReaderFailure,
  ReceiptInput,
  ReceiptReader,
} from '../../../modules/receipt-reader/index.ts';
import { prices } from './prices.ts';
import { instruction } from './prompt.ts';

export type ClaudeReaderOptions = {
  apiKey: string | undefined;
  model: string;
  // Para repetir respuestas grabadas en las pruebas.
  fetch?: typeof globalThis.fetch;
};

// Un ticket de 300 renglones entra; una respuesta que se va de largo cuesta poco (ADR-010).
const maxTokens = 16_000;
// Los reintentos del SDK ante una IA saturada, dentro de los 2 minutos.
const maxRetries = 2;

// Lo que la API no acepta de un esquema de salida (los topes de largo) se saca; se controla igual
// al validar con el contrato.
function apiSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(apiSchema);
  if (typeof value !== 'object' || value === null) return value;
  const skip = new Set(['$schema', 'maxLength', 'maxItems']);
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !skip.has(key))
      .map(([key, inner]) => [key, apiSchema(inner)]),
  );
}

export const transcriptSchema = apiSchema(z.toJSONSchema(transcript)) as Record<string, unknown>;

function parts(input: ReceiptInput): Part[] {
  if (input.kind === 'text') return [{ kind: 'text', text: input.text }];
  if (input.kind === 'pdf') return [{ kind: 'pdf', bytes: input.bytes }];
  return input.images.map((image) => ({ kind: 'jpeg', bytes: image.bytes }));
}

const failures: Record<ExtractFailure, ReaderFailure> = {
  'no-credit': { kind: 'no-credit' },
  'no-key': { kind: 'no-key' },
  unavailable: { kind: 'unavailable' },
  timeout: { kind: 'timeout' },
  refused: { kind: 'refused' },
  'invalid-response': { kind: 'invalid' },
  'bad-request': { kind: 'invalid' },
};

const stepOfKey = {
  lines: 'store-and-date',
  footerDiscounts: 'lines-and-discounts',
} as const;

export function createClaudeReader(options: ClaudeReaderOptions): ReceiptReader {
  const extractor = createExtractor({
    apiKey: options.apiKey,
    model: options.model,
    prices,
    maxTokens,
    effort: 'low',
    maxRetries,
    ...(options.fetch === undefined ? {} : { fetch: options.fetch }),
  });
  return {
    id: 'ai',
    reportsSteps: true,
    async read(input, { signal, onStep }) {
      const result = await extractor.extract({
        system: instruction,
        parts: parts(input),
        schema: transcriptSchema,
        signal,
        onKey: (key) => {
          if (key === 'lines' || key === 'footerDiscounts') onStep(stepOfKey[key]);
        },
      });
      const { costMicroUsd } = result;
      if (!result.ok) {
        return { ok: false, failure: failures[result.failure], costMicroUsd, model: options.model };
      }
      const parsed = transcript.safeParse(result.json);
      if (!parsed.success) {
        return { ok: false, failure: { kind: 'invalid' }, costMicroUsd, model: result.model };
      }
      const read: Transcript = parsed.data;
      return { ok: true, transcript: read, costMicroUsd, model: result.model };
    },
  };
}
