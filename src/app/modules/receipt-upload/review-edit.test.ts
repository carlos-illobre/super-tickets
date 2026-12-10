// Corregir los datos en la revisión (03 · R4.3): cada uno en su hoja, con lo que hay que escribir si
// no se entiende, y «Deshacer» (00 · R3.5).

import type { ReviewResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { reviewTicket } from '../../testing/receipts.ts';
import { lastDraft, openReview, ready } from '../../testing/review.ts';
import { frameKit } from '../../views/standard/app/frame-kit.ts';
import { reviewKit } from '../../views/standard/receipt-upload/review-kit.ts';

describe('corregir', () => {
  it('receipt-upload-E17: con un renglón marcado, al corregir el importe ya cierra: «Cierra» y desaparece la marca', async () => {
    const lines = reviewTicket().draft.lines.map((line, index) =>
      index === 0 ? { ...line, amountCents: 1_440_875 } : line,
    );
    const server = await openReview([200, reviewTicket({ lines, totalCents: 7_708_215 })]);
    await ready();
    expect(reviewKit.title()).toBe('No cierra por $ 1.250,00');
    expect(reviewKit.flaggedLines()).toEqual(['Cacao Nesquik 800 Gr']);
    expect(reviewKit.chips()).toEqual(['1 dato dudoso']);
    expect(reviewKit.lines()[0]?.at(-1)).toBe(
      '1 un. × $ 13.158,75 da $ 13.158,75, no $ 14.408,75. Tocá para corregir.',
    );
    await reviewKit.editLine(0);
    expect(reviewKit.sheetTitle()).toBe('Corregir renglón');
    expect(reviewKit.value('Importe')).toBe('14408,75');
    await reviewKit.type('Importe', '13158,75');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.title()).toBe('Cierra');
    expect(reviewKit.clean()).toBe(true);
    expect(reviewKit.why()).toEqual(['Ya podés guardarlo.']);
    expect(reviewKit.flaggedLines()).toEqual([]);
    await waitFor(() => expect(lastDraft(server)?.version).toBe(3));
    expect(lastDraft(server)?.draft.lines[0]?.amountCents).toBe(1_315_875);
    await waitFor(() => expect(frameKit.notice()).toBe('Corregido: Cacao Nesquik 800 Gr'));
  });

  it('receipt-upload-E47: tocar «Falta la sucursal» lleva a la sucursal', async () => {
    const lines = reviewTicket().draft.lines.map((line, index) =>
      index === 1 ? { ...line, unitPriceCents: null } : line,
    );
    await openReview([
      200,
      reviewTicket({
        lines,
        branch: { number: null, address: null },
        flags: [{ field: 'lines.1.unitPriceCents', reason: 'unread' }],
      }),
    ]);
    await ready();
    expect(reviewKit.chips()).toEqual(['1 dato dudoso', 'Falta la sucursal']);
    expect(reviewKit.lines()[1]?.at(-1)).toBe('Hay datos sin leer. Tocá para completarlos.');
    expect(reviewKit.lines()[1]?.[2]).toBe('1,095 kg × sin leer');
    await reviewKit.tapChip('Falta la sucursal');
    expect(reviewKit.highlighted()).toBe('f-branch');
    await reviewKit.tapChip('1 dato dudoso');
    expect(reviewKit.highlighted()).toBe('it-1');
    await reviewKit.editFact('Sucursal');
    expect(reviewKit.value('Número de sucursal')).toBe('');
    expect(reviewKit.value('Dirección')).toBe('');
  });

  it('una anulación se escribe con su signo', async () => {
    const first = reviewTicket().draft.lines[0] as ReviewResponse['draft']['lines'][number];
    await openReview([
      200,
      reviewTicket({ lines: [{ ...first, quantityMilli: -1000, amountCents: -1_315_875 }] }),
    ]);
    await ready();
    await reviewKit.editLine(0);
    expect(reviewKit.value('Importe')).toBe('-13158,75');
  });

  it('la sucursal, la hora y el número se corrigen en su hoja; vacíos quedan sin dato', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.editFact('Sucursal');
    expect(reviewKit.value('Número de sucursal')).toBe('383');
    await reviewKit.type('Número de sucursal', '');
    await reviewKit.type('Dirección', 'Av. Rivadavia 100');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.facts()[1]).toEqual(['Sucursal', 'Av. Rivadavia 100', null, null]);
    await reviewKit.editFact('Hora');
    await reviewKit.type('Hora y minutos', '25:00');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí la hora así: 18:54');
    await reviewKit.type('Hora y minutos', '');
    await reviewKit.sheetPress('Listo');
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.facts().slice(3)).toEqual([
      ['Hora', 'sin hora', null, null],
      ['Comprobante', 'sin número', null, null],
    ]);
    await waitFor(() => expect(lastDraft(server)?.draft.receiptNumber).toBeNull());
    expect(lastDraft(server)?.draft).toMatchObject({
      time: null,
      branch: { number: null, address: 'Av. Rivadavia 100' },
    });
  });

  it('la fecha y el total piden cómo escribirlos; el total corregido cierra la cuenta', async () => {
    await openReview();
    await ready();
    await reviewKit.editFact('Fecha');
    expect(reviewKit.value('Día, mes y año')).toBe('06/12/2026');
    await reviewKit.type('Día, mes y año', '');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí la fecha, por ejemplo 06/12/2026');
    await reviewKit.type('Día, mes y año', '31/02/2026');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí la fecha así: 06/12/2026');
    await reviewKit.type('Día, mes y año', '5/12/2026');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.facts()[2]).toEqual(['Fecha', '05/12/2026', null, null]);
    await reviewKit.editTotal();
    expect(reviewKit.value('Lo que dice el ticket')).toBe('75832,15');
    await reviewKit.type('Lo que dice el ticket', '');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí el total del ticket');
    await reviewKit.type('Lo que dice el ticket', 'mucho');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.sheetError()).toBe('Escribí el importe así: 13.158,75');
    await reviewKit.type('Lo que dice el ticket', '77.082,15');
    await reviewKit.sheetPress('Listo');
    expect(reviewKit.title()).toBe('Cierra');
  });

  it('«Deshacer» deja lo corregido como estaba, también en el servidor', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.editTotal();
    await reviewKit.type('Lo que dice el ticket', '77082,15');
    await reviewKit.sheetPress('Listo');
    await waitFor(() => expect(frameKit.notice()).toBe('Total cambiado'));
    await frameKit.undo();
    expect(reviewKit.title()).toBe('No cierra por $ 1.250,00');
    await waitFor(() => expect(lastDraft(server)?.version).toBe(4));
    expect(lastDraft(server)?.draft.totalCents).toBe(7_583_215);
  });

  it('tocar afuera cierra la hoja sin cambiar nada', async () => {
    const server = await openReview();
    await ready();
    await reviewKit.editFact('Comprobante');
    await reviewKit.type('Como figura en el ticket', '1');
    await reviewKit.closeSheet();
    expect(reviewKit.sheetTitle()).toBeNull();
    expect(lastDraft(server)).toBeNull();
  });
});
