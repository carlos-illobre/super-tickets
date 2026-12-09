// Las rutas de las compras, con sesión (diseño de purchases, «API»): el detalle de una compra para
// mirarlo (04 · R3.1) y sus copias chicas, que se piden recién con «Ver ticket» (R3.2).
import { fail } from '@carlos-illobre/server-kit';
import type { PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { copyOf, type Db } from './data.ts';

const path = '/api/purchases';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;
const positionOf = (c: Context) =>
  z.coerce.number().check(z.int(), z.minimum(1)).safeParse(c.req.param('position')).data;

export function addRoutes(
  { http, sessions }: Platform,
  db: Db,
  detail: (id: string) => Promise<PurchaseDetail | undefined>,
) {
  http.get(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const found = id === undefined ? undefined : await detail(id);
    if (found === undefined) return fail(c, 404, 'not-found');
    return c.json(found satisfies PurchaseDetail);
  });
  // Una copia nunca cambia: si la compra se reemplaza, la nueva tiene otro id. Así volver a mirarla
  // no gasta datos. Hoy todas son WebP: las de texto llegan con los tickets por mail.
  http.get(`${path}/:id/copies/:position`, sessions.required, async (c) => {
    const id = idOf(c);
    const position = positionOf(c);
    if (id === undefined || position === undefined) return fail(c, 404, 'not-found');
    const copy = await copyOf(db, id, position);
    if (copy === undefined) return fail(c, 404, 'not-found');
    return c.body(copy.bytes as Uint8Array<ArrayBuffer>, 200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
  });
}
