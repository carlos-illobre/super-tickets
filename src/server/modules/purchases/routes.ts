// Las rutas de las compras, con sesión (diseño de purchases, «API»): la lista de un mes (04 · R2), el
// detalle de una compra (R3.1), corregirla (R4), borrarla (R5) y sus copias chicas, que se piden recién con «Ver
// ticket» (R3.2).
import { fail, readBody } from '@carlos-illobre/server-kit';
import {
  changeBody,
  deleteBody,
  type PurchaseChange,
  type PurchaseDetail,
  type PurchasesMonth,
} from '@super-tickets/shared/contracts/purchases';
import { localDate, monthOf } from '@super-tickets/shared/time';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import { copyOf, type Db } from './data.ts';

const path = '/api/purchases';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;
const positionOf = (c: Context) =>
  z.coerce.number().check(z.int(), z.minimum(1)).safeParse(c.req.param('position')).data;

// Un mes que existe y no es posterior al en curso (R2.3).
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

export type Readers = {
  detail(id: string): Promise<PurchaseDetail | undefined>;
  month(month: string, today: string): Promise<PurchasesMonth>;
  correct(id: string, version: number, change: PurchaseChange): Promise<PurchaseChange>;
  remove(id: string, version: number): Promise<void>;
};

const changeStep = readBody(changeBody);
const deleteStep = readBody(deleteBody);

export function addRoutes({ http, sessions, clock }: Platform, db: Db, read: Readers) {
  http.get(path, sessions.required, async (c) => {
    const today = localDate(clock.now());
    const month = c.req.query('month') ?? monthOf(today);
    if (!monthPattern.test(month) || month > monthOf(today)) return fail(c, 422, 'bad-month');
    return c.json(await read.month(month, today));
  });
  http.get(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const found = id === undefined ? undefined : await read.detail(id);
    if (found === undefined) return fail(c, 404, 'not-found');
    return c.json(found satisfies PurchaseDetail);
  });
  // Corregir (R4): la compra como quedó y el cambio inverso para «Deshacer».
  http.patch(`${path}/:id`, sessions.required, changeStep.step, async (c) => {
    const id = idOf(c);
    if (id === undefined) return fail(c, 404, 'not-found');
    const { version, change } = changeStep.of(c);
    const undo = await read.correct(id, version, change);
    return c.json({ purchase: await read.detail(id), undo });
  });
  // Borrar (R5), con la versión que se vio.
  http.delete(`${path}/:id`, sessions.required, deleteStep.step, async (c) => {
    const id = idOf(c);
    if (id === undefined) return fail(c, 404, 'not-found');
    await read.remove(id, deleteStep.of(c).version);
    return c.body(null, 204);
  });
  // Una copia nunca cambia: si la compra se reemplaza, la nueva tiene otro id. Así volver a mirarla
  // no gasta datos. La de un ticket que vino en el texto de un mail es ese texto.
  http.get(`${path}/:id/copies/:position`, sessions.required, async (c) => {
    const id = idOf(c);
    const position = positionOf(c);
    if (id === undefined || position === undefined) return fail(c, 404, 'not-found');
    const copy = await copyOf(db, id, position);
    if (copy === undefined) return fail(c, 404, 'not-found');
    const text = copy.kind === 'text';
    return c.body((text ? copy.text : copy.bytes) as string, 200, {
      'Content-Type': text ? 'text/plain; charset=utf-8' : 'image/webp',
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
  });
}
