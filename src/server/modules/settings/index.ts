// La fachada del módulo settings del servidor (diseño de settings): la tolerancia (08 · R2.1), que
// los demás leen de la copia en memoria, y lo que cuesta leer tickets (08 · R3), que lee por sus
// puertos `ReadingCosts` y `PurchaseSummaries`, que modules.ts conecta con las fachadas de
// receipt-reader y de purchases (así no se cierra un ciclo; arquitectura, «Los módulos»).
import type { Platform, ServerModule } from '../../platform/modules.ts';
import { type Db, readSetting } from './data.ts';
import type { PurchaseSummaries, ReadingCosts } from './ports.ts';
import { addCostsRoute, addToleranceRoute } from './routes.ts';
import { settingsSchema } from './schema.ts';

export type { PurchaseSummaries, ReadingCosts } from './ports.ts';

export type Settings = { balanceToleranceCents(): number };

export const toleranceKey = 'balance-tolerance-cents';

export function settingsModule(costs: ReadingCosts, purchases: PurchaseSummaries) {
  // La copia en memoria: se lee al registrarse y se renueva con cada cambio.
  const memory = { toleranceCents: 0 };
  const settings: Settings = { balanceToleranceCents: () => memory.toleranceCents };
  const module: ServerModule = {
    name: 'settings',
    schema: settingsSchema,
    async register(platform: Platform) {
      const db = platform.db as Db;
      memory.toleranceCents = (await readSetting(db, toleranceKey)).value as number;
      addCostsRoute(platform, costs, purchases);
      addToleranceRoute(platform, db, (cents) => {
        memory.toleranceCents = cents;
      });
    },
  };
  return { module, settings };
}
