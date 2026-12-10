// Los avisos de los tickets por mail (03 · R3.4, R3.6): llegan con la aplicación cerrada, así que
// cada uno deja su aviso, se guarde, quede para revisar, sea repetido o no se pueda leer.
import { blankPdf } from '@carlos-illobre/images/testing';
import type { Notice } from '@super-tickets/shared/contracts/receipt-upload';
import { describe, expect, it, vi } from 'vitest';
import { mailServer } from '../../testing/mail.ts';
import { diarcoTranscript, unbalancedTranscript } from '../../testing/receipts.ts';
import { photo } from '../../testing/upload.ts';
import type { ReaderResult } from '../receipt-reader/index.ts';

const answer = (transcript = diarcoTranscript): ReaderResult => ({
  ok: true,
  transcript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
});
const pdf = (pages: number, name = 'ticket.pdf') => ({
  filename: name,
  contentType: 'application/pdf',
  bytes: blankPdf(pages),
});

type Server = Awaited<ReturnType<typeof mailServer>>;

const kinds = async (mail: Server) => {
  const body = await (await mail.json('GET', '/api/receipt-upload/pending')).json();
  return (body as { notices: Notice[] }).notices.map(({ kind }) => kind).sort();
};
const settled = (mail: Server) =>
  vi.waitFor(async () =>
    expect((await mail.pending()).every(({ state }) => state !== 'reading')).toBe(true),
  );

describe('los avisos de los tickets por mail', () => {
  it('receipt-upload-E34: dos PDF, uno que cierra y otro ya cargado: uno se guarda, el otro queda «Repetido», y cada uno deja su aviso', async () => {
    const mail = await mailServer();
    mail.script.answer(answer());
    await mail.deliver({ attachments: [pdf(1)] });
    await vi.waitFor(async () => expect(await kinds(mail)).toEqual(['saved']));
    const [first] = (
      (await (await mail.json('GET', '/api/receipt-upload/pending')).json()) as {
        notices: Notice[];
      }
    ).notices;
    await mail.json('POST', '/api/receipt-upload/notices/seen', { ids: [first?.id] });
    mail.script.answer(answer({ ...diarcoTranscript, receiptNumber: '02809-00999999' }));
    mail.script.answer(answer());
    await mail.deliver({ messageId: '<dos@example.com>', attachments: [pdf(1), pdf(2, 'b.pdf')] });
    await settled(mail);
    expect(await kinds(mail)).toEqual(['duplicate', 'saved']);
    expect((await mail.pending()).map(({ state }) => state)).toEqual(['duplicate']);
  });

  it('uno que no cierra deja «para revisar»', async () => {
    const mail = await mailServer();
    mail.script.answer(answer(unbalancedTranscript));
    await mail.deliver({ text: 'DIARCO' });
    await settled(mail);
    expect(await kinds(mail)).toEqual(['to-review']);
  });

  it('receipt-upload-E15: la foto de un perro queda «No se pudo leer», con su aviso, y solo se descarta', async () => {
    const mail = await mailServer();
    mail.script.answer({
      ok: false,
      failure: { kind: 'not-a-receipt' },
      costMicroUsd: 100,
      model: 'claude-haiku-5-5',
    });
    await mail.deliver({
      attachments: [{ filename: 'perro.jpg', contentType: 'image/jpeg', bytes: await photo(3) }],
    });
    await settled(mail);
    const [ticket] = await mail.pending();
    expect(ticket).toMatchObject({ source: 'mail', state: 'failed', failure: 'not-a-receipt' });
    expect(await kinds(mail)).toEqual(['failed']);
    expect((await mail.retry(ticket?.id as string)).status).toBe(409);
  });

  it('un PDF demasiado largo, sin leerse, también deja su aviso', async () => {
    const mail = await mailServer();
    await mail.deliver({ attachments: [pdf(21)] });
    expect(await kinds(mail)).toEqual(['failed']);
  });

  it('los de la cámara no dejan aviso si no se guardan: se ven en Inicio mientras se leen', async () => {
    const mail = await mailServer();
    mail.script.answer(answer(unbalancedTranscript));
    const id = await mail.reserve(1);
    await mail.sendPart(id, 1, await photo(1));
    await settled(mail);
    expect(await kinds(mail)).toEqual([]);
  });
});
