// Las rutas de los comercios, con sesión (diseño de stores, «API»): la lista para elegir el comercio
// de un ticket en la revisión (R1.4; 03 · R4.3), Comercios y un comercio (05 · pantallas 1 y 2), y
// cambiar el nombre de un comercio o de una sucursal (R1.3, R2.4) y unir dos sucursales (R2.5).
import { type Clock, type Events, fail, readBody } from '@carlos-illobre/server-kit';
import {
  mergeBranchesBody,
  renameBody,
  type StoreChoice,
  type StoreDetail,
  type StoreList,
} from '@super-tickets/shared/contracts/stores';
import { localDate } from '@super-tickets/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { allStores } from './data.ts';
import type { StoreEvents } from './events.ts';
import { type ListDeps, storeDetail, storeList } from './list.ts';
import { mergeBranches } from './merge.ts';
import { rename } from './rename.ts';

const path = '/api/stores';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

const renameStep = readBody(renameBody);
const mergeStep = readBody(mergeBranchesBody);

type Deps = ListDeps & { clock: Clock; events: Events<StoreEvents> };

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
  // El comercio y la sucursal cambian de nombre igual.
  const renames = [
    [`${path}/:id`, 'stores.stores', 'store'],
    [`${path}/branches/:id`, 'stores.branches', 'branch'],
  ] as const;
  for (const [route, table, key] of renames)
    http.patch(route, sessions.required, renameStep.step, async (c) => {
      const id = idOf(c);
      if (id === undefined) return fail(c, 404, 'not-found');
      const { renamed, undo } = await rename(deps.db, table, id, renameStep.of(c));
      return c.json({ [key]: renamed, undo });
    });
  http.post(`${path}/branches/merge`, sessions.required, mergeStep.step, async (c) =>
    c.json(await mergeBranches(deps, mergeStep.of(c))),
  );
}
