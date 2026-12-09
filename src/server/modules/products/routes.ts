// Las rutas de los productos, con sesión (diseño de products, «API»): la lista y el buscador
// (06 · R4).
import { fail } from '@carlos-illobre/server-kit';
import { maxQueryLength, type ProductList } from '@supermercado/shared/contracts/products';
import type { Platform } from '../../platform/modules.ts';
import { type ListDeps, productList } from './list.ts';

const path = '/api/products';

export function addRoutes({ http, sessions }: Platform, deps: ListDeps) {
  http.get(path, sessions.required, async (c) => {
    const query = c.req.query('q') ?? '';
    if (query.length > maxQueryLength) return fail(c, 422, 'bad-query');
    return c.json((await productList(deps, query)) satisfies ProductList);
  });
}
