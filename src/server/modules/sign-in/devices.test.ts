// Los celulares con la huella (01 · R2.3, R4; 08 · R4): habilitarla solo con Google en ese mismo
// celular, la lista, «Quitar» con su «Deshacer» de un minuto y el borrado después.
import { createAuthenticator } from '@carlos-illobre/sign-in/testing';
import { describe, expect, it } from 'vitest';
import {
  post,
  signInServer,
  signInWithGoogle,
  signInWithPasskey,
  type TestServer,
  trustDevice,
} from '../../testing/sign-in.ts';

const path = '/api/sign-in/trusted-devices';
const list = async (server: TestServer, cookie: string) =>
  (await server.request(path, { headers: { Cookie: cookie } })).json();
const remove = (server: TestServer, id: string, cookie: string) =>
  server.request(`${path}/${id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
const restore = (server: TestServer, id: string, cookie: string) =>
  post(server, `${path}/${id}/restore`, {}, cookie);

describe('habilitar la huella', () => {
  it('queda en la lista con su nombre, la fecha y el último uso, y marca este celular', async () => {
    const server = await signInServer();
    const { cookie } = await trustDevice(server, 'moto', 'Moto g84');
    server.clock.advance(60 * 60_000);
    const { cookie: pc } = await signInWithGoogle(server, 'pc');
    expect(await list(server, cookie)).toEqual({
      today: '2026-12-08',
      canTrustThisDevice: false,
      trustedDevices: [
        {
          id: expect.any(String),
          deviceName: 'Moto g84',
          createdAt: '2026-12-08',
          lastUsedAt: { date: '2026-12-08', time: '12:00' },
          isThisDevice: true,
        },
      ],
    });
    expect((await list(server, pc)).canTrustThisDevice).toBe(true);
    expect(server.platform.audit.read(2026).map(({ type }) => type)).toContain(
      'trusted-device-added',
    );
    await server.close();
  });

  it('exige haber entrado con Google en ese mismo celular', async () => {
    const server = await signInServer();
    const { authenticator } = await trustDevice(server, 'moto');
    const { cookie: byPasskey } = await signInWithPasskey(server, 'moto', authenticator);
    const body = { deviceId: 'moto', deviceName: 'Moto' };
    const options = (cookie: string, deviceId = 'moto') =>
      post(server, `${path}/register-options`, { ...body, deviceId }, cookie);
    expect(await (await options(byPasskey)).json()).toEqual({ error: 'google-required' });
    const { cookie: pc } = await signInWithGoogle(server, 'pc');
    expect((await options(pc)).status).toBe(403);
    expect((await options(pc, 'pc')).status).toBe(200);
    expect((await post(server, `${path}/register-options`, body)).status).toBe(401);
    await server.close();
  });

  it('rechaza una respuesta de otro dispositivo, una que no cierra y un desafío usado', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server, 'pc');
    const authenticator = createAuthenticator('https://super-tickets.test');
    const options = async () =>
      (
        await post(server, `${path}/register-options`, { deviceId: 'pc', deviceName: 'PC' }, cookie)
      ).json();
    const send = (response: unknown, deviceId = 'pc') =>
      post(server, path, { deviceId, response }, cookie);
    expect((await send(authenticator.create(await options()), 'otro')).status).toBe(401);
    const bad = authenticator.create(await options(), { badAttestation: true });
    expect(await (await send(bad)).json()).toEqual({ error: 'passkey-failed' });
    expect((await send({ id: 'x' })).status).toBe(401);
    const good = authenticator.create(await options());
    expect(await (await send(good)).json()).toEqual({ ok: true });
    expect((await send(good)).status).toBe(401);
    await server.close();
  });
});

describe('quitar la huella', () => {
  it('sign-in-E11: el quitado ya no entra y aparece «Deshacer»; el otro sigue igual', async () => {
    const server = await signInServer();
    const moto = await trustDevice(server, 'moto', 'Moto g84');
    const iphone = await trustDevice(server, 'iphone', 'iPhone');
    const [first] = (await list(server, iphone.cookie)).trustedDevices;
    const removed = await remove(server, first.id, iphone.cookie);
    expect(await removed.json()).toEqual({ undoUntil: '2026-12-08T15:01:00.000Z' });
    expect((await signInWithPasskey(server, 'moto', moto.authenticator)).start.passkey).toBeNull();
    const again = await signInWithPasskey(server, 'iphone', iphone.authenticator);
    expect(again.response.status).toBe(200);
    expect((await remove(server, first.id, again.cookie)).status).toBe(404);
    await server.close();
  });

  it('«Deshacer» dentro del minuto la vuelve; pasado el minuto ya no, y se borra', async () => {
    const server = await signInServer();
    const moto = await trustDevice(server, 'moto');
    const [device] = (await list(server, moto.cookie)).trustedDevices;
    await remove(server, device.id, moto.cookie);
    server.clock.advance(59_000);
    expect(await (await restore(server, device.id, moto.cookie)).json()).toEqual({ ok: true });
    expect((await signInWithPasskey(server, 'moto', moto.authenticator)).response.status).toBe(200);
    const { cookie } = await signInWithGoogle(server, 'pc');
    await remove(server, device.id, cookie);
    server.clock.advance(61_000);
    expect((await restore(server, device.id, cookie)).status).toBe(404);
    expect((await list(server, cookie)).trustedDevices).toEqual([]);
    expect(server.platform.audit.read(2026).map(({ type }) => type)).toEqual(
      expect.arrayContaining(['trusted-device-removed', 'trusted-device-restored']),
    );
    await server.close();
  });

  it('un identificador que no es de una huella no se encuentra', async () => {
    const server = await signInServer();
    const { cookie } = await signInWithGoogle(server);
    expect((await remove(server, 'no-es-uuid', cookie)).status).toBe(404);
    expect((await restore(server, 'no-es-uuid', cookie)).status).toBe(404);
    await server.close();
  });
});
