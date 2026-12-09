import { describe, expect, it } from 'vitest';
import {
  authenticationOptions,
  type Passkey,
  readResponse,
  registrationOptions,
  verifyAuthentication,
  verifyRegistration,
} from './passkeys.ts';
import { createAuthenticator } from './testing/index.ts';

const rp = { id: 'app.example', name: 'App', origin: 'https://app.example' };
const challenge = (n: number) => Buffer.alloc(32, n).toString('base64url');

async function register(flags = {}) {
  const authenticator = createAuthenticator(rp.origin);
  const options = await registrationOptions(rp, {
    challenge: challenge(1),
    userId: 'dueño',
    userName: 'Celular',
    exclude: [],
  });
  const response = authenticator.create(options, flags);
  return { authenticator, response, passkey: await verifyRegistration(rp, response, challenge(1)) };
}

describe('habilitar la huella', () => {
  it('pide la verificación de la persona, ES256 y credencial residente', async () => {
    const options = await registrationOptions(rp, {
      challenge: challenge(1),
      userId: 'dueño',
      userName: 'Celular',
      exclude: [{ credentialId: 'abc', publicKey: new Uint8Array(), counter: 0, transports: [] }],
    });
    expect(options.challenge).toBe(challenge(1));
    expect(options.authenticatorSelection).toMatchObject({
      residentKey: 'required',
      userVerification: 'required',
    });
    expect(options.pubKeyCredParams).toEqual([{ alg: -7, type: 'public-key' }]);
    expect(options.excludeCredentials).toEqual([{ id: 'abc', type: 'public-key', transports: [] }]);
  });

  it('con una respuesta que cierra, da la huella para guardar', async () => {
    const { authenticator, passkey } = await register();
    expect(passkey).toMatchObject({
      credentialId: authenticator.credentialId,
      counter: 0,
      transports: ['internal', 'hybrid'],
    });
  });

  it('si el navegador no dice por dónde se usa la huella, queda sin esa lista', async () => {
    const { response } = await register();
    const { transports: _, ...inner } = response.response;
    const passkey = await verifyRegistration(rp, { ...response, response: inner }, challenge(1));
    expect(passkey?.transports).toEqual([]);
  });

  it('sin la verificación de la persona o con otro desafío, no', async () => {
    expect((await register({ userVerified: false })).passkey).toBeUndefined();
    expect((await register({ badAttestation: true })).passkey).toBeUndefined();
    const { response } = await register();
    expect(await verifyRegistration(rp, response, challenge(2))).toBeUndefined();
    expect(await verifyRegistration(rp, { basura: true }, challenge(1))).toBeUndefined();
  });
});

describe('entrar con la huella', () => {
  it('pide la huella guardada y, si firma bien, da el contador nuevo', async () => {
    const { authenticator, passkey } = await register();
    const saved = passkey as Passkey;
    const options = await authenticationOptions(rp, { challenge: challenge(3), allow: [saved] });
    expect(options).toMatchObject({ rpId: rp.id, userVerification: 'required' });
    const response = authenticator.get(options, { counter: 5 });
    expect(readResponse(response)).toEqual({
      challenge: challenge(3),
      credentialId: authenticator.credentialId,
    });
    expect(await verifyAuthentication(rp, response, challenge(3), saved)).toBe(5);
  });

  it('una huella que se sincroniza, con el contador siempre en 0, también entra', async () => {
    const { authenticator, passkey } = await register();
    const response = authenticator.get({ challenge: challenge(4) });
    expect(await verifyAuthentication(rp, response, challenge(4), passkey as Passkey)).toBe(0);
  });

  it('otra huella, otro desafío o sin la verificación de la persona, no entra', async () => {
    const { authenticator, passkey } = await register();
    const other = (await register()).passkey as Passkey;
    const response = authenticator.get({ challenge: challenge(5) });
    expect(await verifyAuthentication(rp, response, challenge(5), other)).toBeUndefined();
    expect(
      await verifyAuthentication(rp, response, challenge(6), passkey as Passkey),
    ).toBeUndefined();
    const unverified = authenticator.get({ challenge: challenge(7) }, { userVerified: false });
    expect(
      await verifyAuthentication(rp, unverified, challenge(7), passkey as Passkey),
    ).toBeUndefined();
  });

  it('una respuesta que no se puede leer no dice nada', () => {
    expect(readResponse(undefined)).toBeUndefined();
    expect(readResponse({ id: 'x', response: { clientDataJSON: 'no' } })).toBeUndefined();
    const client = Buffer.from(JSON.stringify({ challenge: 'c' })).toString('base64url');
    expect(readResponse({ id: 1, response: { clientDataJSON: client } })).toBeUndefined();
    const noChallenge = Buffer.from(JSON.stringify({})).toString('base64url');
    expect(readResponse({ id: 'x', response: { clientDataJSON: noChallenge } })).toBeUndefined();
  });
});
