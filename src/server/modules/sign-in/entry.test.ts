// Entrar (01 · R1, R2, R3.4; ADR-012): con Google solo la cuenta de Carlos, con la huella del celular,
// y lo que se usa una sola vez, los topes y la salida.
import { createAuthenticator } from '@carlos-illobre/sign-in/testing';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import {
  carlos,
  googleNonce,
  post,
  signInServer,
  signInWithGoogle,
  signInWithPasskey,
  testGoogle,
  trustDevice,
} from '../../testing/sign-in.ts';

const home = (server: Awaited<ReturnType<typeof signInServer>>, cookie: string) =>
  server.request('/api/sign-in/trusted-devices', { headers: { Cookie: cookie } });

describe('entrar con Google', () => {
  it('sign-in-E03: en un celular nuevo entra con su cuenta y se le ofrece la huella', async () => {
    const server = await signInServer();
    const { response, cookie } = await signInWithGoogle(server, 'celular-nuevo');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ offerPasskey: true });
    const header = response.headers.get('Set-Cookie') ?? '';
    expect(header).toMatch(
      /^__Host-session=[\w-]{43}; Max-Age=86400; Path=\/; HttpOnly; Secure; SameSite=Strict$/,
    );
    expect((await home(server, cookie)).status).toBe(200);
    expect(server.platform.audit.read(2026)).toEqual([
      expect.objectContaining({
        type: 'signed-in',
        data: { method: 'google', deviceId: 'celular-nuevo' },
      }),
    ]);
    await server.close();
  });

  it('sign-in-E05: otra cuenta no entra, no ve nada y no queda su correo en ningún lado', async () => {
    const server = await signInServer();
    const { response, cookie } = await signInWithGoogle(server, 'pc', {
      sub: 'otra',
      email: 'otra@example.com',
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'not-allowed' });
    expect(cookie).toBe('');
    const audit = JSON.stringify(server.platform.audit.read(2026));
    expect(audit).toContain('not-allowed');
    expect(audit).not.toContain('otra@example.com');
    await server.close();
  });

  it('la cuenta queda atada a su sub: con el mismo correo y otro sub no entra', async () => {
    const server = await signInServer();
    expect((await signInWithGoogle(server)).response.status).toBe(200);
    const upper = await signInWithGoogle(server, 'pc', { email: 'CARLOS@example.com' });
    expect(upper.response.status).toBe(200);
    expect((await signInWithGoogle(server, 'pc', { sub: 'robado' })).response.status).toBe(403);
    await server.close();
  });

  it('rechaza un pase sin nonce del servidor, uno usado dos veces y uno vencido', async () => {
    const server = await signInServer();
    const send = (credential: string) =>
      post(server, '/api/sign-in/google', { credential, deviceId: 'pc' });
    const invented = await testGoogle.credential({ ...carlos, nonce: 'inventado' });
    expect(await (await send(invented)).json()).toEqual({ error: 'google-failed' });
    const nonce = await googleNonce(server);
    const once = await testGoogle.credential({ ...carlos, nonce });
    expect((await send(once)).status).toBe(200);
    expect((await send(once)).status).toBe(401);
    const late = await testGoogle.credential({ ...carlos, nonce: await googleNonce(server) });
    server.clock.advance(10 * 60_000);
    expect((await send(late)).status).toBe(401);
    expect((await send('no-es-un-pase')).status).toBe(401);
    await server.close();
  });

  it('el nonce dice para qué cliente, y no da más de 100 vivos de nada', async () => {
    const server = await signInServer();
    const { cookie } = await trustDevice(server, 'moto');
    const { cookie: pc } = await signInWithGoogle(server, 'pc');
    const first = await post(server, '/api/sign-in/google-nonce', {});
    expect(await first.json()).toEqual({
      nonce: expect.any(String),
      clientId: 'cliente-de-prueba',
    });
    await sql`insert into sign_in.nonces (value, purpose, expires_at)
      select 'n' || i, 'google', now() + interval '1 hour' from generate_series(1, 99) i`.execute(
      server.platform.db,
    );
    const refused = await post(server, '/api/sign-in/google-nonce', {});
    expect(await refused.json()).toEqual({ error: 'too-many-requests' });
    expect((await post(server, '/api/sign-in/start', { deviceId: 'moto' }, cookie)).status).toBe(
      429,
    );
    const register = { deviceId: 'pc', deviceName: 'PC' };
    const options = await post(
      server,
      '/api/sign-in/trusted-devices/register-options',
      register,
      pc,
    );
    expect(options.status).toBe(429);
    await server.close();
  });

  it('no deja más de 10 intentos por minuto de la misma dirección', async () => {
    const server = await signInServer();
    for (let i = 0; i < 10; i++) await post(server, '/api/sign-in/start', { deviceId: `d${i}` });
    const refused = await post(server, '/api/sign-in/start', { deviceId: 'otro' });
    expect(refused.status).toBe(429);
    expect(refused.headers.get('Retry-After')).toBe('60');
    expect((await post(server, '/api/sign-in/google-nonce', {})).status).toBe(429);
    const google = { credential: 'pase', deviceId: 'otro' };
    expect((await post(server, '/api/sign-in/google', google)).status).toBe(429);
    const passkey = { response: {}, deviceId: 'otro' };
    expect((await post(server, '/api/sign-in/passkey', passkey)).status).toBe(429);
    await server.close();
  });
});

describe('entrar con la huella', () => {
  it('sign-in-E01: con la huella habilitada se pide enseguida y con ella entra', async () => {
    const server = await signInServer();
    const { authenticator } = await trustDevice(server, 'moto');
    const { start, response, cookie } = await signInWithPasskey(server, 'moto', authenticator);
    expect(start.passkey?.options).toMatchObject({
      rpId: 'super-tickets.test',
      userVerification: 'required',
    });
    expect(response.status).toBe(200);
    expect((await home(server, cookie)).status).toBe(200);
    await server.close();
  });

  it('en un dispositivo sin huella no se pide, y Google ya no la ofrece donde está', async () => {
    const server = await signInServer();
    expect(await (await post(server, '/api/sign-in/start', { deviceId: 'pc' })).json()).toEqual({
      passkey: null,
    });
    await trustDevice(server, 'moto');
    expect(await (await signInWithGoogle(server, 'moto')).response.json()).toEqual({
      offerPasskey: false,
    });
    await server.close();
  });

  it('rechaza una huella sin verificar, un desafío usado y una respuesta que no se lee', async () => {
    const server = await signInServer();
    const { authenticator } = await trustDevice(server, 'moto');
    const start = async () =>
      (await (await post(server, '/api/sign-in/start', { deviceId: 'moto' })).json()).passkey
        .options;
    const send = (response: unknown) =>
      post(server, '/api/sign-in/passkey', { deviceId: 'moto', response });
    const unverified = await send(authenticator.get(await start(), { userVerified: false }));
    expect(await unverified.json()).toEqual({ error: 'passkey-failed' });
    const good = authenticator.get(await start(), { counter: 1 });
    expect((await send(good)).status).toBe(200);
    expect((await send(good)).status).toBe(401);
    expect((await send({ id: 'x' })).status).toBe(401);
    const stale = authenticator.get(await start(), { counter: 1 });
    expect((await send(stale)).status).toBe(401);
    await server.close();
  });

  it('un desafío de Google o de otra huella no sirve, ni una huella que no está', async () => {
    const server = await signInServer();
    const { authenticator } = await trustDevice(server, 'moto');
    const nonce = await googleNonce(server);
    const google = authenticator.get({ challenge: nonce });
    expect(
      (await post(server, '/api/sign-in/passkey', { deviceId: 'moto', response: google })).status,
    ).toBe(401);
    const stranger = createAuthenticator('https://super-tickets.test');
    expect((await signInWithPasskey(server, 'moto', stranger)).response.status).toBe(401);
    await server.close();
  });
});
