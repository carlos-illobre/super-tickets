// Las rutas de los productos, con sesión (diseño de products, «API»): la lista y el buscador
// (06 · R4) y el detalle con la evolución del precio (R5).
import { type Clock, fail } from '@carlos-illobre/server-kit';
import {
  maxQueryLength,
  type ProductDetail,
  type ProductList,
} from '@supermercado/shared/contracts/products';
import { localDate } from '@supermercado/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { productDetail } from './detail.ts';
import { type ListDeps, productList } from './list.ts';

const path = '/api/products';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

type Deps = ListDeps & { clock: Clock };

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
}
