// La confirmación para guardar un servicio (01 · R3.5, E14; ADR-018): con la huella del dispositivo de
// la sesión o, sin huella, con Google y la cuenta de Carlos; cada prueba sirve una vez y la sesión
// sigue igual.
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import { sql } from 'kysely';
import { describe, expect, it } from 'vitest';
import type { RequestSession } from '../../platform/session.ts';
import { testServer } from '../../testing/server.ts';
import {
  carlos,
  googleNonce,
  post,
  signInWithGoogle,
  signInWithPasskey,
  testGoogle,
  trustDevice,
} from '../../testing/sign-in.ts';
import { signInModule } from './index.ts';

async function confirmServer() {
  const signIn = signInModule({ googleKeys: testGoogle.keys });
  const server = await testServer([signIn.module]);
  // La sesión abierta del dispositivo, como la ve una ruta con sesión.
  const sessionOf = async (deviceId: string): Promise<RequestSession> => {
    const { rows } = await sql<RequestSession>`
      select id, device_id as "deviceId", method from sign_in.sessions
      where device_id = ${deviceId} and closed_at is null`.execute(server.platform.db);
    return rows[0] as RequestSession;
  };
  const verify = async (deviceId: string, proof: ConfirmationProof) =>
    signIn.confirmations.verify(await sessionOf(deviceId), proof);
  const audits = () =>
    server.platform.audit
      .read(2026)
      .filter(({ type }) => type.startsWith('confirm'))
      .map(({ type, data }) => [type, data]);
  return { server, verify, audits, sessionOf };
}

const optionsFor = async (
  server: Awaited<ReturnType<typeof testServer>>,
  deviceId: string,
  cookie?: string,
) => post(server, '/api/sign-in/confirm-options', { deviceId }, cookie);

describe('confirmar con la huella', () => {
  it('sign-in-E14: con una sesión abierta con la huella, se pide otra vez; firmada, confirma una vez', async () => {
    const { server, verify, audits, sessionOf } = await confirmServer();
    const { authenticator } = await trustDevice(server, 'moto');
    const { cookie } = await signInWithPasskey(server, 'moto', authenticator);
    const before = await sessionOf('moto');
    const answer = await (await optionsFor(server, 'moto', cookie)).json();
    expect(answer.passkey.options).toMatchObject({ userVerification: 'required' });
    const response = authenticator.get(answer.passkey.options);
    expect(await verify('moto', { passkey: response })).toBe(true);
    expect(await verify('moto', { passkey: response })).toBe(false);
    expect(await sessionOf('moto')).toEqual(before);
    expect(audits()).toEqual([
      ['confirmed', { method: 'passkey', deviceId: 'moto' }],
      ['confirmation-rejected', { method: 'passkey', deviceId: 'moto' }],
    ]);
    await server.close();
  });

  it('sign-in-E14: cancelada o con un desafío de entrar, no confirma y la sesión sigue', async () => {
    const { server, verify, sessionOf } = await confirmServer();
    const { authenticator } = await trustDevice(server, 'moto');
    await signInWithPasskey(server, 'moto', authenticator);
    const before = await sessionOf('moto');
    expect(await verify('moto', { passkey: {} })).toBe(false);
    // La firma de un desafío de entrar no sirve para confirmar.
    const signIn = (await (await post(server, '/api/sign-in/start', { deviceId: 'moto' })).json())
      .passkey.options;
    expect(await verify('moto', { passkey: authenticator.get(signIn) })).toBe(false);
    expect(await sessionOf('moto')).toEqual(before);
    await server.close();
  });

  it('el desafío es del dispositivo de la sesión: otro dispositivo u otra huella no confirman', async () => {
    const { server, verify } = await confirmServer();
    const moto = await trustDevice(server, 'moto');
    const other = await trustDevice(server, 'otro', 'Otro');
    const options = (await (await optionsFor(server, 'moto', moto.cookie)).json()).passkey.options;
    expect(await verify('otro', { passkey: moto.authenticator.get(options) })).toBe(false);
    const again = (await (await optionsFor(server, 'moto', moto.cookie)).json()).passkey.options;
    expect(await verify('moto', { passkey: other.authenticator.get(again) })).toBe(false);
    const bad = (await (await optionsFor(server, 'moto', moto.cookie)).json()).passkey.options;
    expect(
      await verify('moto', { passkey: moto.authenticator.get(bad, { userVerified: false }) }),
    ).toBe(false);
    await server.close();
  });

  it('las opciones piden sesión y el dispositivo de la sesión; sin huella, null', async () => {
    const { server } = await confirmServer();
    const { cookie } = await signInWithGoogle(server, 'pc');
    expect((await optionsFor(server, 'pc')).status).toBe(401);
    expect((await optionsFor(server, 'otro', cookie)).status).toBe(400);
    expect(await (await optionsFor(server, 'pc', cookie)).json()).toEqual({ passkey: null });
    await server.close();
  });

  it('no da un desafío si ya hay 100 de un solo uso vivos', async () => {
    const { server } = await confirmServer();
    const { cookie } = await trustDevice(server, 'moto');
    await sql`insert into sign_in.nonces (value, purpose, expires_at)
      select 'n' || i, 'google', now() + interval '1 hour' from generate_series(1, 100) i`.execute(
      server.platform.db,
    );
    expect((await optionsFor(server, 'moto', cookie)).status).toBe(429);
    await server.close();
  });
});

describe('confirmar con Google', () => {
  it('sign-in-E14: sin huella, la cuenta de Carlos confirma; otra cuenta o un nonce usado, no', async () => {
    const { server, verify, audits } = await confirmServer();
    await signInWithGoogle(server, 'pc');
    const credential = await testGoogle.credential({ ...carlos, nonce: await googleNonce(server) });
    expect(await verify('pc', { google: credential })).toBe(true);
    expect(await verify('pc', { google: credential })).toBe(false);
    const other = await testGoogle.credential({
      ...carlos,
      email: 'otra@example.com',
      nonce: await googleNonce(server),
    });
    expect(await verify('pc', { google: other })).toBe(false);
    const otherSub = await testGoogle.credential({
      ...carlos,
      sub: 'otro-sub',
      nonce: await googleNonce(server),
    });
    expect(await verify('pc', { google: otherSub })).toBe(false);
    expect(await verify('pc', { google: 'no-es-un-pase' })).toBe(false);
    const invented = await testGoogle.credential({ ...carlos, nonce: 'inventado' });
    expect(await verify('pc', { google: invented })).toBe(false);
    // Un desafío de la huella no sirve de `nonce` de Google.
    await trustDevice(server, 'moto');
    const start = await (await post(server, '/api/sign-in/start', { deviceId: 'moto' })).json();
    const challenge = await testGoogle.credential({
      ...carlos,
      nonce: start.passkey.options.challenge,
    });
    expect(await verify('pc', { google: challenge })).toBe(false);
    expect(audits()[0]).toEqual(['confirmed', { method: 'google', deviceId: 'pc' }]);
    await server.close();
  });

  it('tiene tope: después de 10 intentos en un minuto, no confirma ni con la cuenta buena', async () => {
    const { server, verify } = await confirmServer();
    await signInWithGoogle(server, 'pc');
    for (let i = 0; i < 10; i += 1) await verify('pc', { google: 'malo' });
    const credential = await testGoogle.credential({ ...carlos, nonce: await googleNonce(server) });
    expect(await verify('pc', { google: credential })).toBe(false);
    await server.close();
  });
});
