// La fachada del módulo settings del servidor (diseño de settings): la tolerancia (08 · R2.1), que
// los demás leen de la copia en memoria, la dirección de los tickets por mail (08 · R5.1), que sale
// del .env, lo que cuesta leer tickets (08 · R3) y los celulares con la huella (08 · R4), que lee por
// sus puertos `ReadingCosts`, `PurchaseSummaries` y `TrustedDevices`, que modules.ts conecta con las
// fachadas de receipt-reader, purchases y sign-in (así no se cierra un ciclo; arquitectura, «Los
// módulos»).
import { mailboxOf } from '../../platform/config.ts';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import { type Db, readSetting } from './data.ts';
import type { PurchaseSummaries, ReadingCosts, TrustedDevices } from './ports.ts';
import { addCostsRoute, addToleranceRoute } from './routes.ts';
import { settingsSchema } from './schema.ts';
import { addScreenRoute } from './screen.ts';

export type { PurchaseSummaries, ReadingCosts, TrustedDevices } from './ports.ts';

export type Settings = {
  balanceToleranceCents(): number;
  // Nula si el .env no configura el buzón.
  receiptsAddress(): string | null;
};

export const toleranceKey = 'balance-tolerance-cents';

export function settingsModule(
  costs: ReadingCosts,
  purchases: PurchaseSummaries,
  devices: TrustedDevices,
) {
  // La copia en memoria: se lee al registrarse y se renueva con cada cambio.
  const memory = { toleranceCents: 0, receiptsAddress: null as string | null };
  const settings: Settings = {
    balanceToleranceCents: () => memory.toleranceCents,
    receiptsAddress: () => memory.receiptsAddress,
  };
  const module: ServerModule = {
    name: 'settings',
    schema: settingsSchema,
    async register(platform: Platform) {
      const db = platform.db as Db;
      memory.toleranceCents = (await readSetting(db, toleranceKey)).value as number;
      memory.receiptsAddress = mailboxOf(platform.config)?.receiptsAddress ?? null;
      addScreenRoute(platform, db, { costs, devices, receiptsAddress: settings.receiptsAddress });
      addCostsRoute(platform, costs, purchases);
      addToleranceRoute(platform, db, (cents) => {
        memory.toleranceCents = cents;
      });
    },
  };
  return { module, settings };
}
