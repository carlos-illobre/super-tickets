// Grabar respuestas de la IA y repetirlas en las pruebas, sin red ni costo (ADR-006, ADR-009). Se
// pasa como `fetch` del extractor. La grabación guarda el pedido solo por su huella (sha256 del
// cuerpo, que lleva las fotos) y la respuesta tal cual llegó, sin ningún encabezado del pedido: la
// clave nunca se graba.
import { createHash } from 'node:crypto';

export type Recording = {
  /** Armada a mano y no grabada de la API: se reemplaza con una grabación de verdad. */
  handMade: boolean;
  requestHash: string;
  response: { status: number; contentType: string; body: string };
};

type Fetch = typeof globalThis.fetch;

export function requestHash(body: string): string {
  return createHash('sha256').update(body).digest('hex');
}

function bodyOf(init: RequestInit | undefined): string {
  return typeof init?.body === 'string' ? init.body : '';
}

/**
 * Contesta cada pedido con la grabación de su misma huella. Un pedido sin grabación (cambió la
 * instrucción, el esquema o las fotos) vuelve como un error 400 de la API, que no se reintenta.
 */
export function replayFetch(recordings: readonly Recording[]): Fetch {
  return async (_input, init) => {
    const hash = requestHash(bodyOf(init));
    const found = recordings.find((recording) => recording.requestHash === hash);
    if (found === undefined) {
      const message = `No hay grabación para el pedido ${hash}: hay que grabar de nuevo`;
      return Response.json(
        { type: 'error', error: { type: 'invalid_request_error', message } },
        { status: 400 },
      );
    }
    const { status, contentType, body } = found.response;
    return new Response(body, { status, headers: { 'content-type': contentType } });
  };
}

/** Pasa cada pedido a `inner` y entrega la grabación de lo que contestó. */
export function recordingFetch(inner: Fetch, onRecording: (recording: Recording) => void): Fetch {
  return async (input, init) => {
    const response = await inner(input, init);
    const body = await response.text();
    const contentType = response.headers.get('content-type') ?? '';
    onRecording({
      handMade: false,
      requestHash: requestHash(bodyOf(init)),
      response: { status: response.status, contentType, body },
    });
    return new Response(body, { status: response.status, headers: response.headers });
  };
}
