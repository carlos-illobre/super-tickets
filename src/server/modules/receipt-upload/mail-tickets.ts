// Tomar un mail verificado (ADR-013; 03 · R3.3): cada ticket que trae es un ticket en curso de origen
// «mail». Las imágenes se normalizan y los PDF se miran en el contenedor aislado; un PDF de más de 20
// páginas, o de más de lo que entra en un pedido a la IA, queda «No se pudo leer» sin leerse (R3.7).
// El Message-ID se anota en la misma transacción que crea los tickets: un mail que vuelve a llegar no
// se toma dos veces. Los mails ya tomados se olvidan a los 90 días.
import { readParts } from '@carlos-illobre/mail-in';
import { type Clock, newId } from '@carlos-illobre/server-kit';
import type { Platform } from '../../platform/modules.ts';
import type { UploadContext } from './context.ts';
import type { Db } from './data.ts';
import { noticeIfMail } from './notices.ts';
import { type MailTicket, type TicketFailure, ticketsInMail } from './rules.ts';
import { uploadSettings } from './settings.ts';

const { mail: settings } = uploadSettings;

// Un ticket del mail, listo para guardar: leyéndose con sus partes o su texto, o fallido.
type Prepared = {
  failure: TicketFailure | null;
  part: { kind: 'image' | 'pdf'; hash: string; bytes: number; pages: number } | null;
  text: string | null;
};

const failed = (kind: TicketFailure['kind']): Prepared => ({
  failure: { kind } as TicketFailure,
  part: null,
  text: null,
});

async function prepare({ images, files }: Platform, ticket: MailTicket): Promise<Prepared> {
  if (ticket.kind === 'nothing') return failed('not-a-receipt');
  if (ticket.kind === 'text') return { failure: null, part: null, text: ticket.text };
  if (ticket.kind === 'image') {
    const photo = await images.normalize(ticket.bytes);
    if (photo === 'unreadable') return failed('not-a-receipt');
    const part = { kind: 'image' as const, bytes: photo.byteLength, pages: 1 };
    return { failure: null, part: { ...part, hash: await files.save(photo) }, text: null };
  }
  if (ticket.bytes.byteLength > uploadSettings.maxTicketBytes) return failed('too-large');
  const info = await images.pdfInfo(ticket.bytes);
  if (info === 'unreadable') return failed('not-a-receipt');
  if (info.pageCount > settings.maxPdfPages) return failed('too-long');
  const part = { kind: 'pdf' as const, bytes: ticket.bytes.byteLength, pages: info.pageCount };
  return { failure: null, part: { ...part, hash: await files.save(ticket.bytes) }, text: null };
}

async function insertMailTicket(db: Db, id: string, ticket: Prepared, at: Date) {
  await db
    .insertInto('receipt_upload.pending_receipts')
    .values({
      id,
      source: 'mail',
      state: ticket.failure === null ? 'reading' : 'failed',
      failure: ticket.failure === null ? null : JSON.stringify(ticket.failure),
      mail_text: ticket.text,
      part_count: ticket.part?.pages ?? 1,
      last_part_at: at,
      created_at: at,
    })
    .execute();
  if (ticket.part === null) return;
  await db
    .insertInto('receipt_upload.receipt_parts')
    .values({
      pending_receipt_id: id,
      position: 1,
      kind: ticket.part.kind,
      file_hash: ticket.part.hash,
      byte_count: ticket.part.bytes,
      page_count: ticket.part.pages,
    })
    .execute();
}

const seen = (db: Db, messageId: string) =>
  db
    .selectFrom('receipt_upload.mail_seen')
    .select('message_id')
    .where('message_id', '=', messageId)
    .executeTakeFirst();

export function createMailTaker(platform: Platform, ctx: UploadContext) {
  const { db } = ctx;
  platform.jobs.add('mail-seen', async () => {
    const before = new Date(platform.clock.now().getTime() - settings.seenForMs);
    await db.deleteFrom('receipt_upload.mail_seen').where('received_at', '<', before).execute();
  });
  return async (raw: Uint8Array, messageId: string | null) => {
    if (messageId !== null && (await seen(db, messageId)) !== undefined) return;
    const tickets = await ticketsOf(platform, raw);
    await saveTickets({ db, clock: platform.clock }, tickets, messageId);
    for (const { id, ticket } of tickets) {
      if (ticket.failure === null) await ctx.readNew(id);
      else await ctx.changed(id);
    }
  };
}

type NewTicket = { id: string; ticket: Prepared };

async function ticketsOf(platform: Platform, raw: Uint8Array): Promise<NewTicket[]> {
  const tickets: NewTicket[] = [];
  for (const each of ticketsInMail(await readParts(raw, settings))) {
    tickets.push({ id: newId(platform.clock), ticket: await prepare(platform, each) });
  }
  return tickets;
}

// El Message-ID y los tickets, juntos.
async function saveTickets(
  { db, clock }: { db: Db; clock: Clock },
  tickets: NewTicket[],
  messageId: string | null,
) {
  const at = clock.now();
  await db.transaction().execute(async (trx) => {
    if (messageId !== null) {
      await trx
        .insertInto('receipt_upload.mail_seen')
        .values({ message_id: messageId, received_at: at })
        .execute();
    }
    for (const { id, ticket } of tickets) {
      await insertMailTicket(trx, id, ticket, at);
      if (ticket.failure !== null)
        await noticeIfMail(trx, id, { id: newId(clock), kind: 'failed' }, at);
    }
  });
}
