// Qué es un ticket en un mail, del lado del servidor (03 · R3.3, R3.7; ADR-013).
import { blankPdf } from '@carlos-illobre/images/testing';
import type { TestAttachment } from '@carlos-illobre/mail-in/testing';
import type { Kysely } from 'kysely';
import { describe, expect, it, vi } from 'vitest';
import { mailServer } from '../../testing/mail.ts';
import { unbalancedTranscript } from '../../testing/receipts.ts';
import { photo } from '../../testing/upload.ts';
import type { ReaderResult } from '../receipt-reader/index.ts';
import type { DB } from './tables.generated.ts';

const read: ReaderResult = {
  ok: true,
  transcript: unbalancedTranscript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
};
const notReceipt: ReaderResult = {
  ok: false,
  failure: { kind: 'not-a-receipt' },
  costMicroUsd: 100,
  model: 'claude-haiku-5-5',
};

const pdf = (bytes: Uint8Array, name = 'ticket.pdf'): TestAttachment => ({
  filename: name,
  contentType: 'application/pdf',
  bytes,
});
const jpeg = async (seed: number): Promise<TestAttachment> => ({
  filename: `foto-${seed}.jpg`,
  contentType: 'image/jpeg',
  bytes: await photo(seed),
});

type Server = Awaited<ReturnType<typeof mailServer>>;
const db = (mail: Server) => mail.server.platform.db as Kysely<DB>;
const rows = (mail: Server) =>
  db(mail)
    .selectFrom('receipt_upload.pending_receipts')
    .select(['state', 'failure', 'mail_text', 'source'])
    .orderBy('created_at')
    .execute();
const partKinds = async (mail: Server) =>
  (
    await db(mail)
      .selectFrom('receipt_upload.receipt_parts')
      .select(['kind', 'page_count'])
      .execute()
  )
    .map(({ kind, page_count }) => `${kind}:${page_count}`)
    .sort();

describe('los tickets de un mail (03 · R3.3)', () => {
  it('receipt-upload-E12: un mail de Carlos con dos PDF son dos tickets, que se leen', async () => {
    const mail = await mailServer();
    mail.script.answer(read);
    mail.script.answer(read);
    await mail.deliver({ attachments: [pdf(blankPdf(2)), pdf(blankPdf(1), 'otro.pdf')] });
    expect(await partKinds(mail)).toEqual(['pdf:1', 'pdf:2']);
    await vi.waitFor(async () =>
      expect(await mail.pending()).toMatchObject([
        { source: 'mail', state: 'to-review' },
        { source: 'mail', state: 'to-review' },
      ]),
    );
  });

  it('receipt-upload-E38: con un PDF y dos imágenes, un solo ticket, el del PDF; con solo las dos imágenes, dos', async () => {
    const mail = await mailServer();
    for (let at = 0; at < 3; at += 1) mail.script.answer(notReceipt);
    await mail.deliver({ attachments: [await jpeg(1), pdf(blankPdf(1)), await jpeg(2)] });
    expect(await partKinds(mail)).toEqual(['pdf:1']);
    await mail.deliver({
      messageId: '<dos@example.com>',
      attachments: [await jpeg(1), await jpeg(2)],
    });
    expect(await partKinds(mail)).toEqual(['image:1', 'image:1', 'pdf:1']);
    await vi.waitFor(async () => expect(mail.script.inputs).toHaveLength(3));
  });

  it('receipt-upload-E13: sin adjuntos, el ticket es el texto del mail', async () => {
    const mail = await mailServer();
    mail.script.answer(notReceipt);
    await mail.deliver({ text: 'DIARCO BARRIO\r\nTOTAL 77.082,15' });
    expect(await rows(mail)).toMatchObject([
      { source: 'mail', mail_text: 'DIARCO BARRIO\nTOTAL 77.082,15' },
    ]);
    expect(await partKinds(mail)).toEqual([]);
  });

  it('un mail sin adjuntos ni texto no se lee: queda «No se pudo leer»', async () => {
    const mail = await mailServer();
    await mail.deliver({ text: '  ' });
    expect(await mail.pending()).toMatchObject([
      { source: 'mail', state: 'failed', failure: 'not-a-receipt' },
    ]);
    expect(mail.script.inputs).toEqual([]);
  });

  it('una imagen o un PDF que no se pueden abrir no se leen: «No se pudo leer»', async () => {
    const mail = await mailServer();
    const broken = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
    await mail.deliver({
      attachments: [{ filename: 'rota.jpg', contentType: 'image/jpeg', bytes: broken }],
    });
    await mail.deliver({
      messageId: '<pdf-roto@example.com>',
      attachments: [pdf(new TextEncoder().encode('%PDF-1.4 roto'))],
    });
    expect((await rows(mail)).map(({ failure }) => failure)).toEqual([
      { kind: 'not-a-receipt' },
      { kind: 'not-a-receipt' },
    ]);
    expect(mail.script.inputs).toEqual([]);
  });

  it('solo los primeros 10 adjuntos', async () => {
    const mail = await mailServer();
    for (let at = 0; at < 10; at += 1) mail.script.answer(notReceipt);
    const pdfs = Array.from({ length: 12 }, (_, at) => pdf(blankPdf(1), `${at}.pdf`));
    await mail.deliver({ attachments: pdfs });
    expect(await rows(mail)).toHaveLength(10);
  });
});

describe('un PDF demasiado largo (03 · R3.7)', () => {
  it('receipt-upload-E50: uno de 25 páginas no se lee, no cuesta nada y solo se descarta', async () => {
    const mail = await mailServer();
    await mail.deliver({ attachments: [pdf(blankPdf(25))] });
    const [ticket] = await mail.pending();
    expect(ticket).toMatchObject({ source: 'mail', state: 'failed', failure: 'too-long' });
    expect(mail.script.inputs).toEqual([]);
    expect(await partKinds(mail)).toEqual([]);
    const id = ticket?.id as string;
    expect((await mail.retry(id)).status).toBe(409);
    expect((await mail.discard(id)).status).toBe(204);
    expect(await mail.pending()).toEqual([]);
  });

  it('uno de más de 20 MB tampoco: no entra en un pedido a la IA', async () => {
    const mail = await mailServer();
    const big = new Uint8Array(20 * 1024 * 1024 + 1);
    big.set(new TextEncoder().encode('%PDF-1.4\n'));
    await mail.deliver({ attachments: [pdf(big)] });
    expect(await mail.pending()).toMatchObject([{ state: 'failed', failure: 'too-large' }]);
  });
});

describe('el mismo mail dos veces (ADR-013)', () => {
  it('con el mismo Message-ID se toma una sola vez; a los 90 días se olvida', async () => {
    const mail = await mailServer();
    await mail.deliver({ text: '' });
    await mail.deliver({ text: '' });
    expect(await rows(mail)).toHaveLength(1);
    mail.server.clock.advance(89 * 24 * 60 * 60 * 1000);
    await mail.server.jobs.run();
    await mail.deliver({ text: '' });
    expect(await rows(mail)).toHaveLength(1);
    mail.server.clock.advance(2 * 24 * 60 * 60 * 1000);
    await mail.server.jobs.run();
    await mail.deliver({ text: '' });
    expect(await rows(mail)).toHaveLength(2);
  });

  it('uno sin Message-ID se toma cada vez', async () => {
    const mail = await mailServer();
    await mail.deliver({ text: '', messageId: null });
    await mail.deliver({ text: '', messageId: null });
    expect(await rows(mail)).toHaveLength(2);
  });
});
