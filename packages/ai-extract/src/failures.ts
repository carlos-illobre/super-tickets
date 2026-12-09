// Por qué no se pudo extraer, según el error del SDK (ADR-010). Se mira el tipo y el código, nunca
// el texto del mensaje.
import Anthropic from '@anthropic-ai/sdk';

export type ExtractFailure =
  /** La cuenta sin saldo (402). */
  | 'no-credit'
  /** Sin clave, o una que no anda (401, 403). */
  | 'no-key'
  /** Saturada, caída o sin red, después de los reintentos del SDK. */
  | 'unavailable'
  /** Se cortó con la señal de quien pidió. */
  | 'timeout'
  /** El modelo se negó (`stop_reason: "refusal"`). */
  | 'refused'
  /** Contestó algo que no es un JSON entero (cortado por el tope de tokens, por ejemplo). */
  | 'invalid-response'
  /** La API rechazó el pedido (400, 413...): un error del pedido, no de la IA. */
  | 'bad-request';

export function failureOf(error: unknown, aborted: boolean): ExtractFailure {
  if (aborted || error instanceof Anthropic.APIUserAbortError) return 'timeout';
  if (error instanceof Anthropic.APIConnectionError) return 'unavailable';
  if (!(error instanceof Anthropic.APIError)) throw error;
  const status = error.status ?? 0;
  if (status === 402) return 'no-credit';
  if (status === 401 || status === 403) return 'no-key';
  if (status === 408 || status === 429 || status >= 500) return 'unavailable';
  return 'bad-request';
}
