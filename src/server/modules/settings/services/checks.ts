// «Probar» un servicio (08 · R7.4; ADR-018), con sesión y con tope: con los datos que se están por
// guardar, sin guardar ni anotar nada. Sin clave escrita, la que vale; la contraseña guardada de la
// casilla, solo con su servidor y su casilla (E21).
import { fail, readBody } from '@carlos-illobre/server-kit';
import { aiTestBody, mailTestBody } from '@super-tickets/shared/contracts/services';
import type { Platform } from '../../../platform/modules.ts';
import type { ServiceChecks } from '../ports.ts';
import { canUseStoredPassword } from './rules.ts';
import type { ServiceStore } from './store.ts';

const aiTest = readBody(aiTestBody);
const mailTest = readBody(mailTestBody);
// Probar sale a la red: 10 por minuto por sesión.
const testWindow = { max: 10, windowMs: 60_000 };

export type ServiceCheckDeps = {
  store: ServiceStore;
  checks: ServiceChecks;
  aiModels: readonly string[];
};

export function addServiceCheckRoutes(platform: Platform, deps: ServiceCheckDeps) {
  const { http, sessions, limiter } = platform;
  const { store, checks } = deps;
  const tooMany = (id: string) => !limiter.hit(`services-test:${id}`, testWindow).allowed;

  http.post('/api/settings/services/ai/test', sessions.required, aiTest.step, async (c) => {
    if (tooMany(sessions.of(c).id)) return fail(c, 429, 'too-many-requests');
    const { apiKey = store.value('apiKey'), model } = aiTest.of(c);
    if (!deps.aiModels.includes(model)) return fail(c, 400, 'bad-request');
    if (apiKey === undefined) return c.json({ ok: false, problem: 'rejected-key' });
    return c.json(await checks.ai({ apiKey, model }));
  });

  http.post('/api/settings/services/mail/test', sessions.required, mailTest.step, async (c) => {
    if (tooMany(sessions.of(c).id)) return fail(c, 429, 'too-many-requests');
    const { host, user, password: written } = mailTest.of(c);
    const current = { host: store.value('host'), user: store.value('user') };
    const password =
      written ??
      (canUseStoredPassword(current, { host, user }) ? store.value('password') : undefined);
    if (password === undefined) return fail(c, 400, 'password-required');
    return c.json(await checks.mail({ host, user, password }));
  });
}
