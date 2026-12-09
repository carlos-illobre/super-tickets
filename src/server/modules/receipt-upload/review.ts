// Las rutas de la revisión (03 · pantalla 3; diseño de receipt-upload, «API»): el ticket para revisar
// con lo ya corregido, sus fotos para compararlas, guardar lo corregido sin guardar la compra (R4.3,
// R4.5) y guardar la compra (R4.4). «Descartar» es el de los tickets en curso (routes.ts).
import { fail, readBody } from '@carlos-illobre/server-kit';
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import {
  draftBody,
  maxDraftBytes,
  type ReviewResponse,
  saveBody,
} from '@supermercado/shared/contracts/receipt-upload';
import { missingToSave } from '@supermercado/shared/receipt';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import type { UploadContext } from './context.ts';
import { completeByHand, type Db, findTicket, finishReading, partsOf } from './data.ts';
import { readSomething } from './rules.ts';
import { saveTicket } from './save.ts';

const path = '/api/receipt-upload/receipts';
const draft = readBody(draftBody);
const save = readBody(saveBody);
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

// El ticket de la ruta, si existe.
const ticketOf = (c: Context, ctx: UploadContext) => {
  const id = idOf(c);
  return id === undefined ? undefined : findTicket(ctx.db, id);
};

// El ticket de la ruta, si está para revisar.
export async function reviewable(c: Context, ctx: UploadContext) {
  const ticket = await ticketOf(c, ctx);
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

// Las fotos de las partes, para las copias chicas; una que ya no está en el almacén no tiene copia.
export async function imagesOf({ files }: Platform, ctx: UploadContext, id: string) {
  const parts = await partsOf(ctx.db, id);
  const images = await Promise.all(parts.map((part) => files.read(part.file_hash)));
  return images.filter((image) => image !== undefined);
}

// «Guardar» (R4.4): guarda la compra aunque no cierre, con lo que se ve en la revisión. Sin
// comercio, fecha, total o algún importe no se guarda, y se dice qué falta.
function addSave(platform: Platform, ctx: UploadContext) {
  platform.http.post(`${path}/:id/save`, platform.sessions.required, save.step, async (c) => {
    const ticket = await reviewable(c, ctx);
    if (ticket instanceof Response) return ticket;
    if (ticket.version !== save.of(c).version) return fail(c, 409, 'stale');
    const read = ticket.draft as ReviewResponse['draft'];
    const missing = missingToSave(read);
    if (missing.length > 0) return fail(c, 422, 'missing', { missing });
    const images = await imagesOf(platform, ctx, ticket.id);
    const result = await saveTicket(platform, ctx.deps, ctx.removeFiles, {
      id: ticket.id,
      read,
      readingId: ticket.reading_id,
      images,
      storeId: read.storeId ?? null,
      replaces: ticket.replaces,
    });
    // Con lo corregido resultó repetido (R5.7): queda «Repetido», con lo corregido y su falla.
    if (!result.saved) {
      const { duplicateOf } = result;
      const end = { state: 'duplicate', draft: read, duplicateOf } as const;
      await finishReading(
        ctx.db,
        ticket.id,
        { ...end, failure: ticket.failure, readingId: ticket.reading_id },
        'to-review',
      );
      await ctx.changed(ticket.id);
      return fail(c, 409, 'duplicate', { duplicateOf });
    }
    await ctx.changed(ticket.id);
    return c.json({ purchaseId: result.notice.purchaseId, notice: result.notice });
  });
}

// «Completar a mano» (02 · R5.1; E23): uno que no se pudo leer, del que se leyó algo, pasa a revisión
// con lo leído y lo demás vacío y marcado.
function addManual({ http, sessions }: Platform, ctx: UploadContext) {
  http.post(`${path}/:id/manual`, sessions.required, async (c) => {
    const ticket = await ticketOf(c, ctx);
    if (ticket === undefined) return fail(c, 404, 'not-found');
    // Lo que no se leyó ya viene vacío y marcado «sin leer» (receipt-reader).
    const read = ticket.draft as ReadPurchase | null;
    if (!readSomething(read))
      return fail(c, 409, ticket.state === 'failed' ? 'nothing-read' : 'not-failed');
    if (!(await completeByHand(ctx.db, ticket.id, read))) return fail(c, 409, 'not-failed');
    await ctx.changed(ticket.id);
    return c.body(null, 204);
  });
}

export function addReviewRoutes(platform: Platform, ctx: UploadContext) {
  addManual(platform, ctx);
  addTicket(platform, ctx);
  addPhoto(platform, ctx);
  addDraft(platform, ctx);
  addSave(platform, ctx);
}
