// Las rutas de los productos, con sesión (diseño de products, «API»): la lista y el buscador
// (06 · R4), el detalle con la evolución del precio (R5), cambiar el nombre (R2.1), con qué se puede
// unir uno y unir (R3).
import { type Clock, type Events, fail, readBody } from '@carlos-illobre/server-kit';
import {
  maxQueryLength,
  mergeBody,
  type ProductDetail,
  type ProductList,
  renameBody,
} from '@super-tickets/shared/contracts/products';
import { localDate } from '@super-tickets/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { productDetail } from './detail.ts';
import type { ProductEvents } from './events.ts';
import { type ListDeps, productList } from './list.ts';
import { merge, mergeCandidates } from './merge.ts';
import { rename } from './rename.ts';

const path = '/api/products';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

const renameStep = readBody(renameBody);
const mergeStep = readBody(mergeBody);

type Deps = ListDeps & { clock: Clock; events: Events<ProductEvents> };

export function addRoutes({ http, sessions }: Platform, deps: Deps) {
  http.get(path, sessions.required, async (c) => {
    const query = c.req.query('q') ?? '';
    if (query.length > maxQueryLength) return fail(c, 422, 'bad-query');
    return c.json((await productList(deps, query)) satisfies ProductList);
  });
  http.get(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const found = id && (await productDetail(deps, id, localDate(deps.clock.now())));
    if (!found) return fail(c, 404, 'not-found');
    return c.json(found satisfies ProductDetail);
  });
  http.patch(`${path}/:id`, sessions.required, renameStep.step, async (c) => {
    const id = idOf(c);
    if (id === undefined) return fail(c, 404, 'not-found');
    return c.json(await rename(deps, id, renameStep.of(c)));
  });
  http.get(`${path}/:id/merge-candidates`, sessions.required, async (c) => {
    const id = idOf(c);
    const found = id && (await mergeCandidates(deps, id));
    if (!found) return fail(c, 404, 'not-found');
    return c.json(found satisfies ProductList);
  });
  http.post(`${path}/merge`, sessions.required, mergeStep.step, async (c) => {
    const { keepId, removeId } = mergeStep.of(c);
    return c.json(await merge(deps, keepId, removeId));
  });
}
