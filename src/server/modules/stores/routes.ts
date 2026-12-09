// Las rutas de los comercios, con sesión (diseño de stores, «API»): por ahora, la lista para elegir
// el comercio de un ticket en la revisión (R1.4; 03 · R4.3).
import type { StoreChoice } from '@supermercado/shared/contracts/stores';
import type { Platform } from '../../platform/modules.ts';
import { allStores, type Db } from './data.ts';

export function addRoutes({ http, sessions }: Platform, db: Db) {
  http.get('/api/stores/choices', sessions.required, async (c) => {
    const rows = await allStores(db);
    const stores: StoreChoice[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      taxId: row.tax_id,
    }));
    return c.json({ stores });
  });
}
