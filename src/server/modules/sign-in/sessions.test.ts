// La sesión (01 · R1.3, R3.4; ADR-012): sin sesión no se ve nada, vence a las 12 horas sin uso o a
// las 24 desde que se entró, una entrada nueva cierra la anterior del dispositivo, y «Salir».
import { describe, expect, it } from 'vitest';
import { post, signInServer, signInWithGoogle } from '../../testing/sign-in.ts';

const hour = 60 * 60_000;
const list = (server: Awaited<ReturnType<typeof signInServer>>, cookie: string) =>
  server.request('/api/sign-in/trusted-devices', { headers: { Cookie: cookie } });

describe('la sesión', () => {
  it('sign-in-E06: sin entrar, lo de adentro contesta session-closed', async () => {
    const server = await signInServer();
    const response = await server.request('/api/sign-in/trusted-devices');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'session-closed' });
    expect((await list(server, '__Host-session=inventada')).status).toBe(401);
    await server.close();
  });

  it('se reconoce sin consultar la base y anota el uso como mucho una vez por minuto', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    const before = server.queries();
    await list(server, cookie);
    const one = server.queries() - before;
    server.clock.advance(61_000);
    await list(server, cookie);
    expect(server.queries() - before).toBe(2 * one + 1);
    await server.close();
  });

  it('vence a las 12 horas sin pedidos', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    server.clock.advance(11 * hour);
    expect((await list(server, cookie)).status).toBe(200);
    server.clock.advance(12 * hour);
    expect((await list(server, cookie)).status).toBe(401);
    await server.close();
  });

  it('vence a las 24 horas de entrar aunque se use', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    for (let i = 0; i < 4; i++) {
      server.clock.advance(6 * hour);
      expect((await list(server, cookie)).status).toBe(i < 3 ? 200 : 401);
    }
    await server.close();
  });

  it('una entrada nueva en el mismo dispositivo cierra la anterior; la de otro sigue', async () => {
    const server = await signInServer();
    const first = await signInWithGoogle(server, 'pc');
    const other = await signInWithGoogle(server, 'moto');
    await signInWithGoogle(server, 'pc');
    expect((await list(server, first.cookie)).status).toBe(401);
    expect((await list(server, other.cookie)).status).toBe(200);
    await server.close();
  });

  it('sign-in-E12: «Salir» cierra la sesión enseguida y borra la cookie', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    const out = await post(server, '/api/sign-in/sign-out', {}, cookie);
    expect(await out.json()).toEqual({ ok: true });
    expect(out.headers.get('Set-Cookie')).toMatch(/^__Host-session=; Max-Age=0/);
    expect((await list(server, cookie)).status).toBe(401);
    expect((await post(server, '/api/sign-in/sign-out', {})).status).toBe(200);
    expect(server.platform.audit.read(2026).map(({ type }) => type)).toEqual([
      'signed-in',
      'signed-out',
    ]);
    await server.close();
  });
});
