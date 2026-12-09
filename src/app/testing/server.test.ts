// El servidor de prueba de la aplicación: lo que no se le dio contesta un error a la vista.
import { describe, expect, it } from 'vitest';
import { fakeServer } from './server.ts';

describe('el servidor de prueba', () => {
  it('anota cada pedido y contesta un error en lo que no tiene', async () => {
    const server = fakeServer();
    const response = await fetch('/api/otra');
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'sin ruta de prueba: GET /api/otra' });
    expect(server.calls).toEqual([{ route: 'GET /api/otra', body: undefined }]);
  });

  it('una ruta puede contestar según lo que le mandan', async () => {
    fakeServer({ 'POST /api/eco': (body) => [200, body] });
    const response = await fetch('/api/eco', { method: 'POST', body: JSON.stringify({ a: 1 }) });
    expect(await response.json()).toEqual({ a: 1 });
  });
});
