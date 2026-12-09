// Las rutas de un ticket repetido (03 · pantalla 4, R5.3–R5.5; diseño de receipt-upload, «API»): la
// compra guardada y el ticket nuevo lado a lado, y «Reemplazar». «Descartar el nuevo» es el
// «Descartar» de los tickets en curso (routes.ts).
import { fail } from '@carlos-illobre/server-kit';
import type { PurchaseDetail } from '@supermercado/shared/contracts/purchases';
import type { ReadPurchase } from '@supermercado/shared/contracts/receipt-reader';
import type { DuplicateResponse, ReviewDraft } from '@supermercado/shared/contracts/receipt-upload';
import type { FiscalQr } from '@supermercado/shared/fiscal-qr';
import { checkPurchase } from '@supermercado/shared/receipt';
import { formatTaxId } from '@supermercado/shared/tax-id';
import type { Context } from 'hono';
import * as z from 'zod/mini';
import type { Platform } from '../../platform/modules.ts';
import type { UploadContext } from './context.ts';
import { type Db, findTicket, finishReading } from './data.ts';
import { imagesOf } from './review.ts';
import { settle } from './save.ts';

const path = '/api/receipt-upload/receipts';
const idOf = (c: Context) => z.uuid().safeParse(c.req.param('id')).data;

export async function setReplaces(db: Db, id: string, purchaseId: string) {
  await db
    .updateTable('receipt_upload.pending_receipts')
    .set({ replaces: purchaseId })
    .where('id', '=', id)
    .execute();
}

// El ticket de la ruta, si es repetido.
async function duplicateTicket(c: Context, ctx: UploadContext) {
  const id = idOf(c);
  const ticket = id === undefined ? undefined : await findTicket(ctx.db, id);
  if (ticket === undefined) return fail(c, 404, 'not-found');
  if (ticket.state !== 'duplicate') return fail(c, 409, 'not-duplicate');
  return ticket;
}

const previousOf = (detail: PurchaseDetail) => ({
  purchaseId: detail.id,
  store: detail.store.name,
  branch: detail.branch,
  date: detail.date,
  time: detail.time,
  receiptNumber: detail.receiptNumber,
  totalCents: detail.totalCents,
  productCount: detail.items.length,
});

const nextOf = (read: ReadPurchase) => ({
  store: read.store.tradeName ?? (read.store.taxId === null ? null : formatTaxId(read.store.taxId)),
  branch:
    [read.branch.number, read.branch.address].filter((part) => part !== null).join(' · ') || null,
  date: read.date,
  time: read.time,
  receiptNumber: read.receiptNumber,
  totalCents: read.totalCents,
});

// Sin leer, lo que trae el QR; el comercio es el del mismo CUIT, el de la compra guardada.
const fromQr = (qr: FiscalQr, store: string | null) => ({
  store,
  branch: null,
  date: qr.date,
  time: null,
  receiptNumber: qr.receiptNumber,
  totalCents: qr.totalCents,
});

function addDuplicate({ http, sessions }: Platform, ctx: UploadContext) {
  http.get(`${path}/:id/duplicate`, sessions.required, async (c) => {
    const ticket = await duplicateTicket(c, ctx);
    if (ticket instanceof Response) return ticket;
    const detail = await ctx.deps.purchases.detail(ticket.duplicate_of as string);
    const previous = detail === undefined ? null : previousOf(detail);
    const read = ticket.draft as ReadPurchase | null;
    return c.json({
      id: ticket.id,
      read: read !== null,
      previous,
      next: read === null ? fromQr(ticket.qr as FiscalQr, previous?.store ?? null) : nextOf(read),
    } satisfies DuplicateResponse);
  });
}

// «Reemplazar» (R5.4): sigue con el nuevo. Sin leer, se lee; ya leído, se guarda solo si cierra o
// queda para revisar. La compra anterior se borra recién cuando el nuevo queda guardado.
function addReplace(platform: Platform, ctx: UploadContext) {
  platform.http.post(`${path}/:id/replace`, platform.sessions.required, async (c) => {
    const ticket = await duplicateTicket(c, ctx);
    if (ticket instanceof Response) return ticket;
    if (ticket.draft === null) {
      await ctx.replaceAndRead(ticket.id);
      return c.body(null, 204);
    }
    const read = ticket.draft as ReviewDraft;
    const replaces = ticket.duplicate_of as string;
    await setReplaces(ctx.db, ticket.id, replaces);
    const { closes } = checkPurchase(read, ctx.checkOptions());
    const images = await imagesOf(platform, ctx, ticket.id);
    const end = await settle(platform, ctx.deps, ctx.removeFiles, {
      id: ticket.id,
      read,
      readingId: ticket.reading_id,
      images,
      storeId: read.storeId ?? null,
      replaces,
      closes,
    });
    // Uno completado a mano sigue con su falla (R4.1).
    if (end !== undefined)
      await finishReading(
        ctx.db,
        ticket.id,
        { ...end, failure: ticket.failure, readingId: ticket.reading_id },
        'duplicate',
      );
    await ctx.changed(ticket.id);
    return c.body(null, 204);
  });
}

export function addDuplicateRoutes(platform: Platform, ctx: UploadContext) {
  addDuplicate(platform, ctx);
  addReplace(platform, ctx);
}
