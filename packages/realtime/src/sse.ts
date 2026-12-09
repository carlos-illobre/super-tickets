// El lector del SSE: un pedido leído con fetch, abierto solo mientras se espera algo. No usa
// EventSource, que se reconecta solo cada pocos segundos: si se corta, vuelve a abrir solo con la
// pestaña a la vista y con red, como mucho tres veces con espera creciente; después espera a que
// vuelva la red o la vista. Si en `silenceMs` no llegó nada (ni el latido), lo da por cortado y lo
// vuelve a abrir. Si el servidor lo rechaza (sin sesión, un pedido mal hecho), no insiste: avisa y
// termina.
import { canReach, watchReach } from './reach.ts';

export type StreamEvent = { type: string; data: unknown };

export type StreamOptions = {
  // Abre el SSE: un pedido que lo devuelve. Se vuelve a llamar en cada reconexión.
  open: (signal: AbortSignal) => Promise<Response>;
  onEvent: (event: StreamEvent) => void;
  // El servidor no lo aceptó (400, 401, 403, 404), con su estado: no se vuelve a abrir.
  onRefused?: (status: number) => void;
  silenceMs: number;
  wait?: (ms: number) => Promise<void>;
};

const maxRetries = 3;
const refusals = new Set([400, 401, 403, 404]);
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Una vez: abre y lee hasta que se corte o calle demasiado. Devuelve el rechazo, si lo hubo.
async function attempt(options: StreamOptions, signal: AbortSignal, opened: () => void) {
  const silence = new AbortController();
  try {
    const response = await options.open(AbortSignal.any([signal, silence.signal]));
    if (refusals.has(response.status)) return response.status;
    if (!response.ok || !response.body) return undefined;
    opened();
    const awake = watchdog(silence, options.silenceMs);
    await readEvents(
      response.body,
      options.onEvent,
      awake,
      AbortSignal.any([signal, silence.signal]),
    );
  } catch {
    // Cortado, o callado: se decide afuera si se vuelve a abrir.
  }
  return undefined;
}

// Entre un intento y el próximo: la espera creciente o, pasados los reintentos o sin red, esperar a
// que vuelvan la red y la vista. Devuelve los cortes seguidos.
async function pause(failures: number, signal: AbortSignal, wait: (ms: number) => Promise<void>) {
  if (canReach() && failures <= maxRetries) {
    await wait(1000 * 2 ** (failures - 1));
    return failures;
  }
  await nextChance(signal);
  return 0;
}

// Abre el SSE; devuelve cómo cerrarlo.
export function openStream(options: StreamOptions): () => void {
  const { wait = sleep } = options;
  const controller = new AbortController();
  const { signal } = controller;
  let failures = 0;
  const opened = () => {
    failures = 0;
  };
  void (async () => {
    while (!signal.aborted) {
      const refused = await attempt(options, signal, opened);
      if (signal.aborted) return;
      if (refused !== undefined) return options.onRefused?.(refused);
      failures = await pause(failures + 1, signal, wait);
    }
  })();
  return () => controller.abort();
}

// Corta la lectura si pasa ese tiempo sin que llegue nada; devuelve cómo avisar que llegó algo.
function watchdog(silence: AbortController, ms: number): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => silence.abort(), ms);
  };
  arm();
  return arm;
}

// Vuelven la red y la vista, o se cierra.
const nextChance = (signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      if (!canReach() && !signal.aborted) return;
      stop();
      signal.removeEventListener('abort', done);
      resolve();
    };
    const stop = watchReach(done);
    signal.addEventListener('abort', done);
  });

// Un bloque de SSE: sus campos; un comentario (el latido) no tiene ninguno.
function fieldsOf(block: string): Record<string, string> {
  return Object.fromEntries(
    block
      .split('\n')
      .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]),
  );
}

// Lee los bloques a medida que llegan.
async function readEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: StreamOptions['onEvent'],
  awake: () => void,
  stop: AbortSignal,
) {
  const reader = body
    .pipeThrough(new TextDecoderStream() as TransformStream<Uint8Array, string>)
    .getReader();
  // Cerrar o callar corta la lectura aunque el pedido no lo haga solo.
  stop.addEventListener('abort', () => void reader.cancel(), { once: true });
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    awake();
    buffer += value;
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() as string;
    for (const block of blocks) {
      const fields = fieldsOf(block);
      if (fields.event && fields.data)
        onEvent({ type: fields.event, data: JSON.parse(fields.data) });
    }
  }
}
