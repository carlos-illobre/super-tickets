// Entrar en las pruebas del servidor (ADR-006): un Google de prueba con sus llaves, el servidor con
// esas llaves, entrar con la cuenta de Carlos (u otra) y una huella de prueba. Devuelve la cookie para
// los pedidos que exigen sesión.
import { createAuthenticator, createTestGoogle } from '@carlos-illobre/sign-in/testing';
import { createModules, type ModulesOptions } from '../modules.ts';
import { scriptedReader } from './reader.ts';
import { testConfig, testServer } from './server.ts';
import { testServices } from './services.ts';

export const testGoogle = await createTestGoogle(testConfig.GOOGLE_CLIENT_ID);
export const carlos = { sub: 'sub-de-carlos', email: testConfig.OWNER_GOOGLE_EMAIL };

export type TestServer = Awaited<ReturnType<typeof testServer>>;

// Con el lector de tickets que pida la prueba; si no pide ninguno, uno sin nada preparado.
export const signInServer = (
  options: Partial<ModulesOptions> = {},
  outside: Parameters<typeof testServer>[1] = {},
) =>
  testServer(
    createModules({
      receiptReader: scriptedReader().reader,
      services: testServices,
      ...options,
      signIn: { googleKeys: testGoogle.keys },
    }),
    outside,
  );

const post = (server: TestServer, path: string, body: unknown, cookie?: string) =>
  server.request(path, {
    method: 'POST',
    body: JSON.stringify(body),
    ...(cookie === undefined ? {} : { headers: { Cookie: cookie } }),
  });

// `__Host-session=…` tal como la dejó la respuesta, para mandarla en los pedidos siguientes.
export const cookieOf = (response: Response): string =>
  (response.headers.get('Set-Cookie') ?? '').split(';')[0] as string;

export async function googleNonce(server: TestServer): Promise<string> {
  return ((await (await post(server, '/api/sign-in/google-nonce', {})).json()) as { nonce: string })
    .nonce;
}

// Entra con Google desde ese dispositivo; con `claims`, otra cuenta o un pase distinto.
export async function signInWithGoogle(
  server: TestServer,
  deviceId = 'computadora',
  claims: Record<string, unknown> = {},
) {
  const nonce = await googleNonce(server);
  const credential = await testGoogle.credential({ ...carlos, nonce, ...claims });
  const response = await post(server, '/api/sign-in/google', { credential, deviceId });
  return { response, cookie: cookieOf(response) };
}

// Habilita una huella nueva en ese celular, entrando antes con Google en él.
export async function trustDevice(server: TestServer, deviceId: string, deviceName = 'Moto g84') {
  const authenticator = createAuthenticator(testConfig.PUBLIC_ORIGIN);
  const { cookie } = await signInWithGoogle(server, deviceId);
  const options = await (
    await post(
      server,
      '/api/sign-in/trusted-devices/register-options',
      { deviceId, deviceName },
      cookie,
    )
  ).json();
  const response = authenticator.create(options);
  await post(server, '/api/sign-in/trusted-devices', { deviceId, response }, cookie);
  return { authenticator, cookie };
}

// Entra con la huella: pide las opciones y firma el desafío.
export async function signInWithPasskey(
  server: TestServer,
  deviceId: string,
  authenticator: ReturnType<typeof createAuthenticator>,
) {
  const start = (await (await post(server, '/api/sign-in/start', { deviceId })).json()) as {
    passkey: { options: { challenge: string } } | null;
  };
  const response = authenticator.get(start.passkey?.options ?? { challenge: 'ninguno' });
  const signedIn = await post(server, '/api/sign-in/passkey', { deviceId, response });
  return { start, response: signedIn, cookie: cookieOf(signedIn) };
}

export { post };
