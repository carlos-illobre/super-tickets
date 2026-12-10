// Probar la clave sin gastar: la consulta del modelo y lo que significa cada respuesta.
import { describe, expect, it } from 'vitest';
import { checkKey } from './check.ts';

// Una API de mentira: contesta con el estado pedido y anota adónde se pidió y con qué clave.
function fakeApi(status: number) {
  const asked: { url: string; key: string | null }[] = [];
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    asked.push({ url: request.url, key: request.headers.get('authorization') });
    const body = status === 200 ? { id: 'claude-haiku-5-5', type: 'model' } : { type: 'error' };
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return { fetch: fetch as typeof globalThis.fetch, asked };
}

const options = { apiKey: 'sk-ant-prueba', model: 'claude-haiku-5-5' };

describe('probar la clave', () => {
  it('consulta el modelo en la API de Anthropic, con la clave, y anda', async () => {
    const api = fakeApi(200);
    expect(await checkKey({ ...options, fetch: api.fetch })).toEqual({ ok: true });
    expect(api.asked).toEqual([
      { url: 'https://api.anthropic.com/v1/models/claude-haiku-5-5', key: 'Bearer sk-ant-prueba' },
    ]);
  });

  it('401 o 403: la clave no sirve; 404: el modelo no existe; lo demás, no se llegó', async () => {
    const problem = async (status: number) =>
      checkKey({ ...options, fetch: fakeApi(status).fetch });
    expect(await problem(401)).toEqual({ ok: false, problem: 'rejected-key' });
    expect(await problem(403)).toEqual({ ok: false, problem: 'rejected-key' });
    expect(await problem(404)).toEqual({ ok: false, problem: 'unknown-model' });
    expect(await problem(529)).toEqual({ ok: false, problem: 'unreachable' });
    const down = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof globalThis.fetch;
    expect(await checkKey({ ...options, fetch: down, timeoutMs: 1000 })).toEqual({
      ok: false,
      problem: 'unreachable',
    });
  });
});
