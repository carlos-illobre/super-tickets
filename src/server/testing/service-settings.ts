// Configuración de los servicios en las pruebas del servidor (ADR-018): un servidor con la sesión de
// Carlos para ver, probar y guardar los servicios con la prueba de Google, y la fachada de settings.
import { type ModulesOptions, wireModules } from '../modules.ts';
import type { Config } from '../platform/config.ts';
import { scriptedReader } from './reader.ts';
import { testServer } from './server.ts';
import { fakeChecks, servicesConfig, testServices } from './services.ts';
import { carlos, googleNonce, post, signInWithGoogle, testGoogle } from './sign-in.ts';

// `mail`: el buzón de prueba, para ver cómo se reconecta.
export async function servicesServer(
  config: Partial<Config> = servicesConfig,
  mail?: ModulesOptions['mail'],
) {
  const fake = fakeChecks();
  const wired = wireModules({
    receiptReader: scriptedReader().reader,
    signIn: { googleKeys: testGoogle.keys },
    services: { ...testServices, checks: fake.checks },
    ...(mail === undefined ? {} : { mail }),
  });
  const server = await testServer(wired.modules, { config });
  const { cookie } = await signInWithGoogle(server, 'pc');
  const headers = { Cookie: cookie };
  const view = async () =>
    (await (await server.request('/api/settings', { headers })).json()).services;
  // Una prueba de Google con la cuenta de Carlos (u otra), como la manda la aplicación.
  const googleProof = async (claims: Record<string, unknown> = {}) => ({
    google: await testGoogle.credential({ ...carlos, nonce: await googleNonce(server), ...claims }),
  });
  const put = (service: 'ai' | 'mail', body: unknown) =>
    server.request(`/api/settings/services/${service}`, {
      method: 'PUT',
      body: JSON.stringify(body),
      headers,
    });
  const test = (service: 'ai' | 'mail', body: unknown) =>
    post(server, `/api/settings/services/${service}/test`, body, cookie);
  const changes = () =>
    server.platform.audit
      .read(2026)
      .filter(({ type }) => type.startsWith('service'))
      .map(({ type, data }) => [type, data]);
  return {
    ...{ server, settings: wired.settings, cookie, view, googleProof, put, test, changes },
    asked: fake.asked,
  };
}
