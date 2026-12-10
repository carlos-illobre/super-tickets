// Cómo se ve cada servicio en Configuración (08 · R7.2, R7.3, R7.7, R7.10): cada dato con de dónde
// sale, las claves solo con cómo terminan, lo que le falta al mail y si se puede guardar.
import type { ServicesView } from '@super-tickets/shared/contracts/services';
import { secretEnding } from './rules.ts';
import { type Field, mailFields, type ServiceStore } from './store.ts';

export function servicesViewOf(store: ServiceStore, models: readonly string[]): ServicesView {
  const plain = (field: Field) => ({
    value: store.value(field) ?? null,
    source: store.source(field),
  });
  const secret = (field: Field) => ({
    last4: secretEnding(store.value(field)),
    source: store.source(field),
  });
  return {
    canSave: store.canSave,
    models: [...models],
    ai: { apiKey: secret('apiKey'), model: plain('model') },
    mail: {
      host: plain('host'),
      user: plain('user'),
      password: secret('password'),
      receiptsAddress: plain('receiptsAddress'),
      ownerAddress: plain('ownerAddress'),
      missing: mailFields.filter((field) => store.value(field) === undefined),
    },
  };
}
