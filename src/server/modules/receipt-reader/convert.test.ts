import type { Transcript } from '@supermercado/shared/contracts/receipt-reader';
import { describe, expect, it } from 'vitest';
import { diarcoTranscript } from '../../testing/receipts.ts';
import { parseReceiptDate, parseReceiptTime, toReadPurchase } from './convert.ts';

const line = diarcoTranscript.lines[0] as Transcript['lines'][number];
const withLine = (changes: Partial<Transcript['lines'][number]>): Transcript => ({
  ...diarcoTranscript,
  lines: [{ ...line, ...changes }],
});

describe('la transcripción a compra leída', () => {
  it('receipt-reader-E01: el ticket de Diarco queda con sus datos convertidos y sin marcas', () => {
    const read = toReadPurchase(diarcoTranscript);
    expect(read).toMatchObject({
      store: { tradeName: 'Diarco Barrio', taxId: '30607371799' },
      branch: { number: '383', address: 'Av. San Martín 546' },
      date: '2026-12-06',
      time: '18:54',
      receiptNumber: '02809-00202637',
      footerDiscounts: [
        { name: '15% Billeteras Virtuales', amountCents: 413566 },
        { name: '15% En Cortes de Carne Vacuna Selecc', amountCents: 787920 },
      ],
      subtotalCents: 8909700,
      totalCents: 7708215,
      unitCount: 9,
      flags: [],
    });
    expect(read.lines).toHaveLength(6);
    expect(read.lines[1]).toEqual({
      description: 'Bife De Chorizo En Trozo x Kg',
      code: '17637',
      codeKind: 'internal',
      quantityMilli: 1095,
      unit: 'kg',
      unitPriceCents: 2549900,
      amountCents: 2792141,
      discounts: [{ name: '15% En Cortes de Carne Vacuna Seleccionada', amountCents: 418822 }],
      cleanName: 'Bife de chorizo en trozo',
    });
    expect(read.lines.map((each) => each.quantityMilli)).toEqual([
      1000, 1095, 965, 2000, 3000, 1000,
    ]);
  });

  it('receipt-reader-E03: un precio unitario borroso queda vacío y marcado, nunca calculado', () => {
    const read = toReadPurchase(withLine({ unitPrice: null }));
    expect(read.lines[0]?.unitPriceCents).toBeNull();
    expect(read.lines[0]?.amountCents).toBe(1315875);
    expect(read.flags).toEqual([{ field: 'lines.0.unitPriceCents', reason: 'unread' }]);
  });

  it('receipt-reader-E05: propone el nombre limpio y guarda igual la descripción del ticket', () => {
    const milk = diarcoTranscript.lines[4] as Transcript['lines'][number];
    const read = toReadPurchase({ ...diarcoTranscript, lines: [milk] });
    expect(read.lines[0]).toMatchObject({
      description: 'Leche LS Ultra Entera Fortificada c/ vitaminas 3 Sachet 1L',
      cleanName: 'Leche La Serenísima entera ultra 1 L',
    });
  });

  it('receipt-reader-E21: 7790895000997 es código de barras y 17637 un código interno', () => {
    const read = toReadPurchase(diarcoTranscript);
    expect(read.lines[3]).toMatchObject({ code: '7790895000997', codeKind: 'barcode' });
    expect(read.lines[1]).toMatchObject({ code: '17637', codeKind: 'internal' });
  });

  it('un renglón sin código queda sin código y sin marca (02 · R4.5)', () => {
    for (const code of [null, '  ']) {
      const read = toReadPurchase(withLine({ code, cleanName: null }));
      expect(read.lines[0]).toMatchObject({ code: null, codeKind: null, cleanName: null });
      expect(read.flags).toEqual([]);
    }
  });

  it('receipt-reader-E15: un CUIT con un dígito cambiado se toma como no leído', () => {
    const read = toReadPurchase({
      ...diarcoTranscript,
      store: { tradeName: 'Diarco Barrio', taxId: '30-60737179-8' },
    });
    expect(read.store.taxId).toBeNull();
    expect(read.flags).toEqual([{ field: 'store.taxId', reason: 'unread' }]);
  });

  it('marca cada dato que tiene que estar y no se leyó o no se entiende', () => {
    const read = toReadPurchase({
      ...diarcoTranscript,
      store: { tradeName: ' ', taxId: null },
      branch: { number: null, address: '' },
      date: '31/02/2026',
      time: '25:00',
      receiptNumber: null,
      lines: [
        {
          ...line,
          description: null,
          quantity: 'uno',
          amount: '13.158,7x',
          discounts: [{ name: null, amount: null }],
        },
      ],
      footerDiscounts: [{ name: 'Cupón', amount: 'mucho' }],
      subtotal: '89.O97,00',
      total: null,
      unitCount: '9,5',
    });
    expect(read.branch).toEqual({ number: null, address: null });
    expect(read.flags.map((each) => each.field)).toEqual([
      'store.tradeName',
      'store.taxId',
      'date',
      'time',
      'receiptNumber',
      'lines.0.quantityMilli',
      'lines.0.description',
      'lines.0.amountCents',
      'lines.0.discounts.0.name',
      'lines.0.discounts.0.amountCents',
      'footerDiscounts.0.amountCents',
      'subtotalCents',
      'totalCents',
      'unitCount',
    ]);
    expect(read.flags.every((each) => each.reason === 'unread')).toBe(true);
  });

  it('lo que el ticket puede no traer queda vacío sin marca', () => {
    const read = toReadPurchase({ ...diarcoTranscript, subtotal: null, unitCount: null });
    expect(read).toMatchObject({ subtotalCents: null, unitCount: null, flags: [] });
  });

  it('una anulación en negativo y una cantidad con decimales sin «x Kg»', () => {
    const voided = toReadPurchase(withLine({ quantity: '-1', amount: '-13158,75' })).lines[0];
    expect(voided).toMatchObject({ quantityMilli: -1000, amountCents: -1315875, unit: 'unit' });
    const weighed = toReadPurchase(withLine({ quantity: '0,500', byWeight: false })).lines[0];
    expect(weighed).toMatchObject({ quantityMilli: 500, unit: 'kg' });
  });
});

describe('la fecha y la hora del ticket', () => {
  it('lee la fecha con año de cuatro o dos cifras', () => {
    expect(parseReceiptDate('06/12/2026')).toBe('2026-12-06');
    expect(parseReceiptDate('6-12-26')).toBe('2026-12-06');
    expect(parseReceiptDate('29/02/2026')).toBeUndefined();
    expect(parseReceiptDate('06/13/2026')).toBeUndefined();
    expect(parseReceiptDate('ayer')).toBeUndefined();
  });

  it('lee la hora con o sin segundos', () => {
    expect(parseReceiptTime('18:54:54')).toBe('18:54');
    expect(parseReceiptTime('8:05')).toBe('08:05');
    expect(parseReceiptTime('18:60')).toBeUndefined();
    expect(parseReceiptTime('mediodía')).toBeUndefined();
  });
});
