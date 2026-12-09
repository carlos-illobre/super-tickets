// El canal de la pestaña: a lo sumo uno, abierto solo mientras algo pide un tema, la pestaña está a
// la vista y hay red. Cuando cambian los temas pedidos se vuelve a abrir con los de ahora (son pocos
// y cambian poco). Los cambios de un mismo dibujo se juntan en una microtarea. Cada evento va a
// quienes pidieron su tema; el canal no sabe qué significa ninguno.
import { canReach, watchReach } from './reach.ts';
import { openStream } from './sse.ts';

export type TopicHandler = (data: unknown) => void;

export type RealtimeOptions = {
  // La ruta del SSE, sin los temas: `/api/realtime`.
  path: string;
  fetch?: typeof globalThis.fetch;
  // Las cabeceras de cada pedido (la versión del contrato).
  headers?: () => Record<string, string>;
  // El latido llega cada 25 s; pasado esto sin nada, se da por cortado.
  silenceMs?: number;
  // El servidor no lo aceptó: por ejemplo, la sesión se cerró.
  onRefused?: (status: number) => void;
};

type Open = { close: () => void; topics: string };

type State = {
  options: RealtimeOptions;
  wanted: Map<string, Set<TopicHandler>>;
  current: Open | undefined;
};

function close(state: State) {
  state.current?.close();
  state.current = undefined;
}

function open(state: State, topics: string[]) {
  const { options, wanted } = state;
  const fetcher = options.fetch ?? ((...args) => globalThis.fetch(...args));
  const query = topics.map((topic) => `topics=${encodeURIComponent(topic)}`).join('&');
  state.current = {
    topics: topics.join(','),
    close: openStream({
      open: (signal) =>
        fetcher(`${options.path}?${query}`, { headers: options.headers?.() ?? {}, signal }),
      onEvent: ({ type, data }) => {
        for (const handler of wanted.get(type) ?? []) handler(data);
      },
      onRefused: (status) => {
        state.current = undefined;
        options.onRefused?.(status);
      },
      silenceMs: options.silenceMs ?? 40_000,
    }),
  };
}

// Deja el canal como lo pide la pestaña: cerrado, abierto o con los temas de ahora.
function sync(state: State) {
  const topics = [...state.wanted.keys()].sort();
  if (topics.length === 0 || !canReach()) return close(state);
  if (state.current?.topics === topics.join(',')) return;
  close(state);
  open(state, topics);
}

export function createRealtime(options: RealtimeOptions) {
  const state: State = { options, wanted: new Map(), current: undefined };
  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      sync(state);
    });
  };
  watchReach(schedule);

  return {
    // Pide un tema; devuelve cómo dejar de pedirlo.
    want(topic: string, handler: TopicHandler): () => void {
      const handlers = state.wanted.get(topic) ?? new Set<TopicHandler>();
      handlers.add(handler);
      state.wanted.set(topic, handlers);
      schedule();
      return () => {
        handlers.delete(handler);
        if (handlers.size === 0) state.wanted.delete(topic);
        schedule();
      };
    },
    isOpen: () => state.current !== undefined,
  };
}

export type Realtime = ReturnType<typeof createRealtime>;
