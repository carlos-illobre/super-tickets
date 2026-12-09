// Las rutas de la revisión (03 · pantalla 3; diseño de receipt-upload, «API»): el ticket para revisar
// con lo ya corregido, sus fotos para compararlas y guardar lo corregido sin guardar la compra (R4.3,
// R4.5).
import { fail, readBody } from '@carlos-illobre/server-kit';
import {
  draftBody,
  maxDraftBytes,
  type ReviewResponse,
} from '@supermercado/shared/contracts/receipt-upload';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import type { UploadContext } from './context.ts';
import { type Db, findTicket, partsOf } from './data.ts';

const path = '/api/receipt-upload/receipts';
const draft = readBody(draftBody);
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

// El ticket de la ruta, si está para revisar.
export async function reviewable(c: Context, ctx: UploadContext) {
  const id = idOf(c);
  const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
  if (ticket === undefined) return fail(c, 404, 'not-found');
  if (ticket.state !== 'to-review') return fail(c, 409, 'not-to-review');
  return ticket;
}

// Lo corregido queda en el ticket si nadie lo cambió desde la versión que tenía la aplicación.
async function updateDraft(db: Db, id: string, value: unknown, version: number) {
  const row = await db
    .updateTable('receipt_upload.pending_receipts')
    .set({ draft: JSON.stringify(value), version: version + 1 })
    .where('id', '=', id)
    .where('state', '=', 'to-review')
    .where('version', '=', version)
    .returning('version')
    .executeTakeFirst();
  return row?.version;
}

function addTicket({ http, sessions }: Platform, ctx: UploadContext) {
  http.get(`${path}/:id`, sessions.required, async (c) => {
    const ticket = await reviewable(c, ctx);
    if (ticket instanceof Response) return ticket;
    return c.json({
      id: ticket.id,
      source: ticket.source,
      partCount: ticket.part_count,
      version: ticket.version,
      draft: ticket.draft as ReviewResponse['draft'],
      toleranceCents: ctx.checkOptions().toleranceCents,
    } satisfies ReviewResponse);
  });
}

// La foto normalizada de una parte, recién cuando Carlos toca «Ver foto»: no queda en el celular
// (constitución, V).
function addPhoto({ http, sessions, files }: Platform, ctx: UploadContext) {
  http.get(`${path}/:id/parts/:position`, sessions.required, async (c) => {
    const ticket = await reviewable(c, ctx);
    if (ticket instanceof Response) return ticket;
    const position = Number(c.req.param('position'));
    const part = (await partsOf(ctx.db, ticket.id)).find((each) => each.position === position);
    const bytes = part && (await files.read(part.file_hash));
    return bytes ? photoOf(c, bytes) : fail(c, 404, 'not-found');
  });
}

const photoOf = (c: Context, bytes: Uint8Array) =>
  c.body(bytes as Uint8Array<ArrayBuffer>, 200, {
    'Content-Type': 'image/jpeg',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });

function addDraft({ http, sessions }: Platform, ctx: UploadContext) {
  http.largeJson(`${path}/:id/draft`, maxDraftBytes, sessions.required, draft.step, async (c) => {
    const ticket = await reviewable(c, ctx);
    if (ticket instanceof Response) return ticket;
    const body = draft.of(c);
    const version = await updateDraft(ctx.db, ticket.id, body.draft, body.version);
    if (version === undefined) return fail(c, 409, 'stale');
    await ctx.changed(ticket.id);
    return c.json({ version });
  });
}

export function addReviewRoutes(platform: Platform, ctx: UploadContext) {
  addTicket(platform, ctx);
  addPhoto(platform, ctx);
  addDraft(platform, ctx);
}
