// Respuestas de la IA armadas a mano, con el mismo formato que manda la API con el flujo abierto
// (eventos SSE), para las pruebas y para las grabaciones hechas a mano del juego de prueba.
export type ReplyUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  iterations?: readonly Record<string, unknown>[];
};

export type Reply = {
  model: string;
  /** El texto que escribe el modelo: el JSON de la respuesta. */
  text: string;
  /** De a cuántos caracteres llega el texto. */
  chunk: number;
  stopReason: 'end_turn' | 'refusal' | 'max_tokens';
  usage: ReplyUsage;
  /** Con un bloque de pensamiento vacío antes del texto, como manda Haiku 5.5 por omisión. */
  thinking: boolean;
};

function event(type: string, data: Record<string, unknown>): string {
  return `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
}

function pieces(text: string, size: number): string[] {
  const all: string[] = [];
  for (let start = 0; start < text.length; start += size) all.push(text.slice(start, start + size));
  return all;
}

function thinkingBlock(): string[] {
  return [
    event('content_block_start', {
      index: 0,
      content_block: { type: 'thinking', thinking: '', signature: '' },
    }),
    event('content_block_delta', {
      index: 0,
      delta: { type: 'signature_delta', signature: 'hecha-a-mano' },
    }),
    event('content_block_stop', { index: 0 }),
  ];
}

function textBlock(index: number, reply: Reply): string[] {
  return [
    event('content_block_start', { index, content_block: { type: 'text', text: '' } }),
    ...pieces(reply.text, reply.chunk).map((text) =>
      event('content_block_delta', { index, delta: { type: 'text_delta', text } }),
    ),
    event('content_block_stop', { index }),
  ];
}

/** El principio de la respuesta: lo único que llega si se corta antes de escribir. */
export function messageStart(reply: Pick<Reply, 'model' | 'usage'>): string {
  const { iterations: _, ...usage } = reply.usage;
  const message = {
    id: 'msg_hecho_a_mano',
    type: 'message',
    role: 'assistant',
    model: reply.model,
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage: { ...usage, output_tokens: 1 },
  };
  return event('message_start', { message });
}

export function sseBody(reply: Reply): string {
  const textIndex = reply.thinking ? 1 : 0;
  return [
    messageStart(reply),
    ...(reply.thinking ? thinkingBlock() : []),
    ...textBlock(textIndex, reply),
    event('message_delta', {
      delta: { stop_reason: reply.stopReason, stop_sequence: null },
      usage: reply.usage,
    }),
    event('message_stop', {}),
  ].join('');
}
