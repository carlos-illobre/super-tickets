// Las rutas de los tickets en curso (diseño de receipt-upload, «API»), todas con sesión: reservar un
// ticket, mandar sus partes de a una, reintentar el envío o la lectura, «Sacar otra» y descartar.

import { sniff } from '@carlos-illobre/images';
import { fail, newId, readBody } from '@carlos-illobre/server-kit';
import {
  maxPartBytes,
  type PendingResponse,
  reserveBody,
  seenBody,
} from '@supermercado/shared/contracts/receipt-upload';
import { type FiscalQr, parseFiscalQr } from '@supermercado/shared/fiscal-qr';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import type { ReaderFailure } from '../receipt-reader/index.ts';
import type { UploadContext } from './context.ts';
import {
  deleteTicket,
  findTicket,
  insertTicket,
  partsOf,
  restartSending,
  savePart,
  setState,
} from './data.ts';
import { markSeen } from './notices.ts';
import { fitsInTicket, retryableRead } from './rules.ts';
import { uploadSettings } from './settings.ts';

const path = '/api/receipt-upload/receipts';
const reserve = readBody(reserveBody);
const seen = readBody(seenBody);
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;
const positionOf = (c: Context, count: number) =>
  z.coerce
    .number()
    .check(z.int(), z.minimum(1), z.maximum(count))
    .safeParse(c.req.param('position')).data;

const duplicateByQr = (ctx: UploadContext, qr: FiscalQr) =>
  ctx.deps.purchases.findDuplicate({
    store: { taxId: qr.taxId, tradeName: null },
    receiptNumber: qr.receiptNumber,
    date: qr.date,
    time: null,
    totalCents: qr.totalCents,
  });

// Reservar el ticket: queda «mandándose» hasta que llegue la última parte.
function addReserve({ http, sessions, clock }: Platform, ctx: UploadContext) {
  http.post(path, sessions.required, reserve.step, async (c) => {
    const { partCount, qrText } = reserve.of(c);
    const id = newId(clock);
    // La dirección que trae el QR se lee como texto y nunca se visita.
    const qr = qrText === null ? null : parseFiscalQr(qrText);
    // Con el QR, el repetido se reconoce antes de leer y la lectura no se paga (R5.2).
    const duplicateOf = qr === null ? null : ((await duplicateByQr(ctx, qr)) ?? null);
    await insertTicket(ctx.db, { id, partCount, qr, at: clock.now(), duplicateOf });
    return c.json({ id, duplicateOf });
  });
}

// El ticket y el lugar de una parte que llega, si se puede recibir.
async function target(c: Context, ctx: UploadContext) {
  await ctx.expireSending();
  const id = idOf(c);
  const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
  if (ticket === undefined) return fail(c, 404, 'not-found');
  const position = positionOf(c, ticket.part_count);
  if (position === undefined) return fail(c, 400, 'bad-request');
  if (ticket.state !== 'sending') return fail(c, 409, 'not-sending');
  return { ticket, position };
}

// La foto normalizada en el contenedor aislado, si es una foto que entra en el ticket.
async function normalized(c: Context, { images }: Platform, ctx: UploadContext, at: Target) {
  const photo = new Uint8Array(await c.req.arrayBuffer());
  if (sniff(photo) !== 'jpeg') return fail(c, 400, 'not-a-photo');
  const result = await images.normalize(photo);
  if (result === 'unreadable') return fail(c, 422, 'unreadable');
  const others = (await partsOf(ctx.db, at.ticket.id)).filter((p) => p.position !== at.position);
  const otherBytes = others.reduce((sum, part) => sum + part.byte_count, 0);
  if (!fitsInTicket(otherBytes, result.byteLength, uploadSettings.maxTicketBytes)) {
    return fail(c, 413, 'too-large');
  }
  return { bytes: result, last: others.length + 1 === at.ticket.part_count };
}

type Target = Exclude<Awaited<ReturnType<typeof target>>, Response>;

// Una parte: la foto cruda, que se normaliza en el contenedor aislado y va al almacén por su huella.
// Con la última, empieza la lectura.
function addPart(platform: Platform, ctx: UploadContext) {
  const { http, sessions, clock, files } = platform;
  http.upload(`${path}/:id/parts/:position`, maxPartBytes, sessions.required, async (c) => {
    const at = await target(c, ctx);
    if (at instanceof Response) return at;
    const photo = await normalized(c, platform, ctx, at);
    if (photo instanceof Response) return photo;
    const hash = await files.save(photo.bytes);
    const replaced = await savePart(
      ctx.db,
      { ticketId: at.ticket.id, position: at.position, hash, bytes: photo.bytes.byteLength },
      clock.now(),
    );
    if (replaced !== undefined && replaced !== hash) await ctx.removeFiles([replaced]);
    if (photo.last) await ctx.startReading(at.ticket.id, at.ticket.duplicate_of !== null);
    return c.body(null, 204);
  });
}

// Reintentar (R1.4; 02 · R5.2): una lectura que no terminó vuelve a leerse; uno que no se pudo mandar
// vuelve a «mandándose» y la aplicación manda las partes de nuevo. Si fallaron las fotos no se
// reintenta: se saca otra o se descarta (R5.1).
function addRetry({ http, sessions, clock }: Platform, ctx: UploadContext) {
  http.post(`${path}/:id/retry`, sessions.required, async (c) => {
    const id = idOf(c);
    const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
    if (ticket === undefined) return fail(c, 404, 'not-found');
    if (ticket.state === 'failed' && !retryableRead(ticket.failure as ReaderFailure)) {
      return fail(c, 409, 'not-retryable');
    }
    if (await ctx.retryReading(ticket.id)) return c.body(null, 204);
    return resend(c, ctx, ticket.id, clock.now());
  });
}

// Uno que no se pudo mandar vuelve a esperar sus partes.
async function resend(c: Context, ctx: UploadContext, id: string, now: Date) {
  const resumed = await setState(ctx.db, id, 'sending', ['sending', 'send-failed'], {
    lastPartAt: now,
  });
  if (!resumed) return fail(c, 409, 'not-sending');
  await ctx.changed(id);
  return c.body(null, 204);
}

// «Sacar otra» (R2.7), en un ticket de la cámara que no se pudo leer: las fotos nuevas reemplazan a
// las de antes. Después llegan las partes como en uno nuevo.
function addRetake({ http, sessions, clock }: Platform, ctx: UploadContext) {
  http.put(`${path}/:id/parts`, sessions.required, reserve.step, async (c) => {
    const id = idOf(c);
    const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
    if (ticket === undefined) return fail(c, 404, 'not-found');
    const { partCount, qrText } = reserve.of(c);
    const qr = qrText === null ? null : parseFiscalQr(qrText);
    const removed = await restartSending(ctx.db, ticket.id, { partCount, qr, at: clock.now() });
    if (removed === undefined) return fail(c, 409, 'not-failed');
    await ctx.removeFiles(removed);
    if (ticket.reading_id !== null) await ctx.reading.setEnding(ticket.reading_id, 'discarded');
    await ctx.changed(ticket.id);
    return c.body(null, 204);
  });
}

// Descartar (R2.8): se borran el ticket y sus fotos. Uno que se está leyendo no se descarta.
function addDiscard({ http, sessions }: Platform, ctx: UploadContext) {
  http.delete(`${path}/:id`, sessions.required, async (c) => {
    const id = idOf(c);
    const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
    if (ticket === undefined) return fail(c, 404, 'not-found');
    if (ticket.state === 'reading') return fail(c, 409, 'reading');
    const hashes = (await partsOf(ctx.db, ticket.id)).map((part) => part.file_hash);
    await deleteTicket(ctx.db, ticket.id);
    await ctx.removeFiles(hashes);
    if (ticket.reading_id !== null) await ctx.reading.setEnding(ticket.reading_id, 'discarded');
    await ctx.changed(ticket.id);
    return c.body(null, 204);
  });
}

// Los tickets en curso y los avisos sin ver (03 · pantalla 2, R2.6): Inicio los trae con /api/home;
// esto, al cambiar alguno. Los avisos que la aplicación ya mostró no vuelven.
function addPending({ http, sessions, clock }: Platform, ctx: UploadContext) {
  http.get('/api/receipt-upload/pending', sessions.required, async (c) =>
    c.json((await ctx.pending()) satisfies PendingResponse),
  );
  http.post('/api/receipt-upload/notices/seen', sessions.required, seen.step, async (c) => {
    await markSeen(ctx.db, seen.of(c).ids, clock.now());
    return c.body(null, 204);
  });
}

export function addRoutes(platform: Platform, ctx: UploadContext) {
  addPending(platform, ctx);
  addReserve(platform, ctx);
  addPart(platform, ctx);
  addRetry(platform, ctx);
  addRetake(platform, ctx);
  addDiscard(platform, ctx);
}
