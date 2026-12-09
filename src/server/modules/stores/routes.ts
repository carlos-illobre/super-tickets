// Las rutas de los comercios, con sesión (diseño de stores, «API»): la lista para elegir el comercio
// de un ticket en la revisión (R1.4; 03 · R4.3), Comercios y un comercio (05 · pantallas 1 y 2).
import { type Clock, fail } from '@carlos-illobre/server-kit';
import type { StoreChoice, StoreDetail, StoreList } from '@supermercado/shared/contracts/stores';
import { localDate } from '@supermercado/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { allStores } from './data.ts';
import { type ListDeps, storeDetail, storeList } from './list.ts';

const path = '/api/stores';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

type Deps = ListDeps & { clock: Clock };

export function addRoutes({ http, sessions }: Platform, deps: Deps) {
  const today = () => localDate(deps.clock.now());
  http.get(`${path}/choices`, sessions.required, async (c) => {
    const rows = await allStores(deps.db);
    const stores: StoreChoice[] = rows.map((row) => ({
      id: row.id,
      name: row.name,
      taxId: row.tax_id,
    }));
    return c.json({ stores });
  });
  http.get(path, sessions.required, async (c) =>
    c.json((await storeList(deps, today())) satisfies StoreList),
  );
  http.get(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const found = id && (await storeDetail(deps, id, today()));
    if (!found) return fail(c, 404, 'not-found');
    return c.json(found satisfies StoreDetail);
  });
}
