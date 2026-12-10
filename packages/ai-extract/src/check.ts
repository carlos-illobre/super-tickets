// Probar una clave y un modelo sin gastar (ADR-018 de Super Tickets): consulta el modelo en la API de
// Anthropic, que no cobra. 401 o 403: la clave no sirve; 404: el modelo no existe; cualquier otra
// cosa (la red, un 5xx, el tope de tiempo): no se pudo llegar. No dice si queda saldo.
import Anthropic from '@anthropic-ai/sdk';

export type KeyProblem = 'rejected-key' | 'unknown-model' | 'unreachable';
export type KeyCheck = { ok: true } | { ok: false; problem: KeyProblem };

export type KeyCheckOptions = {
  apiKey: string;
  model: string;
  /** Cuánto se espera la respuesta, sin reintentos. */
  timeoutMs?: number;
  /** Para contestar a mano en las pruebas. */
  fetch?: typeof globalThis.fetch | undefined;
};

export async function checkKey(options: KeyCheckOptions): Promise<KeyCheck> {
  // La dirección va fija, como al leer: la clave no sale a otro lado.
  const client = new Anthropic({
    apiKey: options.apiKey,
    baseURL: 'https://api.anthropic.com',
    maxRetries: 0,
    timeout: options.timeoutMs ?? 20_000,
    fetch: options.fetch,
  });
  try {
    await client.models.retrieve(options.model);
    return { ok: true };
  } catch (error) {
    // El SDK tira siempre un error suyo: con el estado de la respuesta, o sin él si no la hubo.
    const { status } = error as { status?: number };
    if (status === 401 || status === 403) return { ok: false, problem: 'rejected-key' };
    if (status === 404) return { ok: false, problem: 'unknown-model' };
    return { ok: false, problem: 'unreachable' };
  }
}
