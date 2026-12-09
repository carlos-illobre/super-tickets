// Un canal abierto en el servidor: el SSE de una pestaña, qué temas escucha y lo que falta escribir.
// Escribe solo nombres de evento que eligió el servidor y datos con JSON.stringify: nada de afuera
// puede inventar campos de SSE. Un celular que no lee no llena la memoria: pasado el tope, se cierra.

// Hacia dónde se escribe: el SSE del pedido, o uno de mentira en las pruebas.
export type Sink = { write(text: string): Promise<unknown>; close(): void };

export type ClosedReason = 'slow' | 'session-ended' | 'server' | 'client';

export type Channel = ReturnType<typeof createChannel>;

export function createChannel(
  id: string,
  owner: string,
  topics: ReadonlySet<string>,
  sink: Sink,
  maxPendingBytes: number,
) {
  const closeListeners: ((reason: ClosedReason) => void)[] = [];
  let pendingBytes = 0;
  let closed = false;

  const close = (reason: ClosedReason): void => {
    if (closed) return;
    closed = true;
    for (const listener of closeListeners) listener(reason);
    sink.close();
  };

  const write = (text: string): void => {
    if (closed) return;
    pendingBytes += text.length;
    if (pendingBytes > maxPendingBytes) {
      close('slow');
      return;
    }
    void sink.write(text).then(
      () => {
        pendingBytes -= text.length;
      },
      () => close('client'),
    );
  };

  return {
    id,
    // De quién es: la sesión que lo abrió.
    owner,
    topics,
    isClosed: () => closed,
    send(event: string, data: unknown): void {
      write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    },
    // El latido: un comentario de SSE, que la pestaña no muestra.
    beat: () => write(':\n\n'),
    // El que cierra el canal avisa el motivo antes de cortar.
    close(reason: ClosedReason): void {
      if (closed) return;
      write(`event: closed\ndata: ${JSON.stringify({ reason })}\n\n`);
      close(reason);
    },
    onClose: (listener: (reason: ClosedReason) => void) => void closeListeners.push(listener),
  };
}
