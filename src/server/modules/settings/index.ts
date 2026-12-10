// La fachada del módulo settings del servidor (diseño de settings): la tolerancia (08 · R2.1), que
// los demás leen de la copia en memoria; los servicios (R7; ADR-018), sellados en la base con lo del
// .env de respaldo, que el lector y el buzón piden al usarlos; la dirección de los tickets por mail
// (R5.1); lo que cuesta leer tickets (R3) y los celulares con la huella (R4). Lo de otros módulos lo
// lee por sus puertos (`ReadingCosts`, `PurchaseSummaries`, `TrustedDevices`, `Confirmations`), que
// modules.ts conecta con las fachadas de receipt-reader, purchases y sign-in (así no se cierra un
// ciclo; arquitectura, «Los módulos»).
import type { MailboxConfig } from '../../platform/config.ts';
import { ConfigError } from '../../platform/config.ts';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import { type Db, readSetting } from './data.ts';
import type {
  Confirmations,
  PurchaseSummaries,
  ReadingCosts,
  ServiceChecks,
  TrustedDevices,
} from './ports.ts';
import { addCostsRoute, addToleranceRoute } from './routes.ts';
import { settingsSchema } from './schema.ts';
import { addScreenRoute } from './screen.ts';
import { addServiceCheckRoutes } from './services/checks.ts';
import { addServiceSaveRoutes } from './services/routes.ts';
import { createServiceStore, mailFields, type ServiceStore } from './services/store.ts';
import { servicesViewOf } from './services/view.ts';

export type {
  Confirmations,
  PurchaseSummaries,
  ReadingCosts,
  ServiceChecks,
  TrustedDevices,
} from './ports.ts';

export type Settings = {
  balanceToleranceCents(): number;
  // La clave y el modelo de la IA que valen ahora; cada uno puede faltar.
  ai(): { apiKey: string | undefined; model: string | undefined };
  // La cuenta del buzón, o null si le falta algún dato.
  mailbox(): MailboxConfig | null;
  // Avisa cuando se guardan los datos del mail.
  onMailboxChange(listener: () => void): void;
  // Nula si el buzón no está completo.
  receiptsAddress(): string | null;
};

export type SettingsDeps = {
  costs: ReadingCosts;
  purchases: PurchaseSummaries;
  devices: TrustedDevices;
  confirmations: Confirmations;
  // Los modelos con precio del lector con IA (R7.1).
  aiModels: readonly string[];
  checks: ServiceChecks;
};

export const toleranceKey = 'balance-tolerance-cents';

// Los servicios que leen los demás, de lo que vale ahora (ADR-018).
function servicesFacade(store: () => ServiceStore) {
  const listeners: (() => void)[] = [];
  const mailbox = (): MailboxConfig | null => {
    const [host, user, password, receiptsAddress, ownerAddress] = mailFields.map((field) =>
      store().value(field),
    );
    if (!(host && user && password && receiptsAddress && ownerAddress)) return null;
    return { host, user, password, receiptsAddress, ownerAddress };
  };
  return {
    ai: () => ({ apiKey: store().value('apiKey'), model: store().value('model') }),
    mailbox,
    onMailboxChange: (listener: () => void) => {
      listeners.push(listener);
    },
    receiptsAddress: () => mailbox()?.receiptsAddress ?? null,
    mailboxChanged: () => {
      for (const listener of listeners) listener();
    },
  };
}

// El modelo del .env, si hay, tiene que tener precio conocido (ADR-010).
function checkModel(platform: Platform, aiModels: readonly string[]) {
  const model = platform.config.RECEIPT_READER_MODEL;
  if (model !== undefined && model !== '' && !aiModels.includes(model))
    throw new ConfigError('El modelo de RECEIPT_READER_MODEL no tiene precio conocido');
}

export function settingsModule(deps: SettingsDeps) {
  // La copia en memoria: se lee al registrarse y se renueva con cada cambio.
  const memory = { toleranceCents: 0 };
  let services: ServiceStore | undefined;
  const { mailboxChanged, ...facade } = servicesFacade(() => services as ServiceStore);
  const settings: Settings = { balanceToleranceCents: () => memory.toleranceCents, ...facade };
  const module: ServerModule = {
    name: 'settings',
    schema: settingsSchema,
    async register(platform: Platform) {
      const db = platform.db as Db;
      checkModel(platform, deps.aiModels);
      memory.toleranceCents = (await readSetting(db, toleranceKey)).value as number;
      const store = createServiceStore(platform, db);
      services = store;
      await store.load();
      addScreenRoute(platform, db, {
        ...deps,
        receiptsAddress: settings.receiptsAddress,
        services: () => servicesViewOf(store, deps.aiModels),
      });
      addCostsRoute(platform, deps.costs, deps.purchases);
      addToleranceRoute(platform, db, (cents) => {
        memory.toleranceCents = cents;
      });
      addServiceSaveRoutes(platform, { ...deps, store, mailboxChanged });
      addServiceCheckRoutes(platform, { ...deps, store });
    },
  };
  return { module, settings };
}
