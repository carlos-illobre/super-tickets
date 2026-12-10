// Guardar un servicio (08 · R7.5, R7.6, R7.8, R7.9; ADR-018), con sesión: el modelo de la lista, la
// prueba de que es Carlos (que verifica sign-in), los datos sellados y la auditoría con los nombres
// de lo que cambió, nunca los valores. Guardar el mail avisa para que el buzón se reconecte (R7.7).
import { fail, readBody } from '@carlos-illobre/server-kit';
import { aiSaveBody, mailSaveBody } from '@super-tickets/shared/contracts/services';
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import type { Context } from 'hono';
import type { Platform } from '../../../platform/modules.ts';
import type { Confirmations } from '../ports.ts';
import { changesOf } from './rules.ts';
import { type Field, fields, type ServiceStore } from './store.ts';

export type ServiceRouteDeps = {
  store: ServiceStore;
  confirmations: Confirmations;
  aiModels: readonly string[];
  mailboxChanged: () => void;
};

const aiSave = readBody(aiSaveBody);
const mailSave = readBody(mailSaveBody);

export function addServiceSaveRoutes(platform: Platform, deps: ServiceRouteDeps) {
  const { http, sessions, audit } = platform;
  const { store } = deps;

  // Lo común de guardar: la clave maestra, la confirmación, los datos y la auditoría.
  async function save(
    c: Context,
    service: 'ai' | 'mail',
    proof: ConfirmationProof,
    next: Partial<Record<Field, string | null | undefined>>,
  ) {
    if (!store.canSave) return fail(c, 503, 'no-master-key');
    if (!(await deps.confirmations.verify(sessions.of(c), proof)))
      return fail(c, 403, 'confirmation-failed');
    const { write, changed, cleared } = changesOf(next, store);
    if (changed.length + cleared.length === 0) return c.json({ ok: true });
    await store.write(write, cleared);
    const names = (list: Field[]) => list.map((field) => fields[field].name);
    audit.record({
      type: 'service-changed',
      data: { service, changed: names(changed), cleared: names(cleared) },
    });
    if (service === 'mail') deps.mailboxChanged();
    return c.json({ ok: true });
  }

  http.put('/api/settings/services/ai', sessions.required, aiSave.step, async (c) => {
    const { apiKey, model, proof } = aiSave.of(c);
    if (!deps.aiModels.includes(model)) return fail(c, 400, 'bad-request');
    return save(c, 'ai', proof, { apiKey, model });
  });

  http.put('/api/settings/services/mail', sessions.required, mailSave.step, async (c) => {
    const { proof, ...mail } = mailSave.of(c);
    return save(c, 'mail', proof, mail);
  });
}
