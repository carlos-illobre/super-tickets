// Leer un ticket de un mail y guardarlo con su copia (02 · R1.1; 03 · R3.4, R3.5, R6.2).
import { blankPdf } from '@carlos-illobre/images/testing';
import type { SavedNotice } from '@super-tickets/shared/contracts/receipt-upload';
import { describe, expect, it, vi } from 'vitest';
import { mailServer } from '../../testing/mail.ts';
import { diarcoTranscript } from '../../testing/receipts.ts';
import type { ReaderResult } from '../receipt-reader/index.ts';

const closes: ReaderResult = {
  ok: true,
  transcript: diarcoTranscript,
  costMicroUsd: 2100,
  model: 'claude-haiku-5-5',
};

type Server = Awaited<ReturnType<typeof mailServer>>;

// El aviso «Guardada…» que deja, cuando termina de leerse.
async function savedNotice(mail: Server): Promise<SavedNotice> {
  let notice: SavedNotice | undefined;
  await vi.waitFor(async () => {
    const pending = (await (await mail.json('GET', '/api/receipt-upload/pending')).json()) as {
      notices: SavedNotice[];
    };
    [notice] = pending.notices;
    expect(notice).toBeDefined();
  });
  return notice as SavedNotice;
}

const copy = (mail: Server, purchaseId: string, position: number) =>
  mail.json('GET', `/api/purchases/${purchaseId}/copies/${position}`);

describe('leer un ticket de un mail', () => {
  it('receipt-upload-E10: un PDF de dos páginas se lee como PDF, se guarda solo y queda una copia por página', async () => {
    const mail = await mailServer();
    mail.script.answer(closes);
    const pdf = blankPdf(2);
    await mail.deliver({
      attachments: [{ filename: 'ticket.pdf', contentType: 'application/pdf', bytes: pdf }],
    });
    const notice = await savedNotice(mail);
    expect(mail.script.inputs).toEqual([{ kind: 'pdf', bytes: pdf, pageCount: 2 }]);
    expect(notice.summary).toMatchObject({ storeName: 'Diarco Barrio' });
    const first = await copy(mail, notice.purchaseId, 1);
    expect(first.headers.get('Content-Type')).toBe('image/webp');
    expect((await copy(mail, notice.purchaseId, 2)).status).toBe(200);
    expect((await copy(mail, notice.purchaseId, 3)).status).toBe(404);
    expect(await mail.pending()).toEqual([]);
  });

  it('receipt-upload-E13, receipt-upload-E14: el texto del mail se lee como texto, la copia es ese texto y la fecha es la del ticket', async () => {
    const mail = await mailServer();
    mail.script.answer(closes);
    const text = 'DIARCO BARRIO 06/12/2026\nTOTAL 77.082,15';
    await mail.deliver({ text });
    const notice = await savedNotice(mail);
    expect(mail.script.inputs).toEqual([{ kind: 'text', text }]);
    expect(notice.summary).toMatchObject({ date: '2026-12-06' });
    const response = await copy(mail, notice.purchaseId, 1);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(await response.text()).toBe(text);
  });

  it('la foto de un ticket por mail no se ve en la revisión: no es una foto', async () => {
    const mail = await mailServer();
    mail.script.answer({ ...closes, transcript: { ...diarcoTranscript, total: '1,00' } });
    await mail.deliver({
      attachments: [{ filename: 't.pdf', contentType: 'application/pdf', bytes: blankPdf(1) }],
    });
    await vi.waitFor(async () =>
      expect(await mail.pending()).toMatchObject([{ state: 'to-review' }]),
    );
    const [ticket] = await mail.pending();
    const photo = await mail.json('GET', `/api/receipt-upload/receipts/${ticket?.id}/parts/1`);
    expect(photo.status).toBe(404);
  });
});
