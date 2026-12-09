// Por qué un ticket pasa por revisión (03 · R4.1): cada marca da su motivo, en el orden en que se
// dicen, y el que no cierra dice por cuánto.
import { describe, expect, it } from 'vitest';
import type { Flag } from '../contracts/receipt-reader.ts';
import { type ReasonInput, reviewReasons } from './index.ts';

const input = (flags: Flag[], change: Partial<ReasonInput> = {}): ReasonInput => ({
  flags,
  date: '2026-12-06',
  today: '2026-12-08',
  differenceCents: 0,
  manual: false,
  ...change,
});

const codes = (each: ReasonInput) => reviewReasons(each).map((reason) => reason.code);

describe('por qué pasa por revisión', () => {
  it('receipt-upload-E16: un ticket que no cierra dice por cuánto', () => {
    expect(
      reviewReasons(
        input([{ field: 'totalCents', reason: 'not-balanced' }], { differenceCents: -125_000 }),
      ),
    ).toEqual([{ code: 'not-balanced', cents: 125_000 }]);
  });

  it('cada marca da su motivo, en orden, sin repetirse', () => {
    const flags: Flag[] = [
      { field: 'store', reason: 'no-tax-id' },
      { field: 'date', reason: 'doubtful-date' },
      { field: 'totalCents', reason: 'per-qr' },
      { field: 'receiptNumber', reason: 'per-qr' },
      { field: 'store.taxId', reason: 'per-qr' },
      { field: 'footerDiscounts.0.amountCents', reason: 'footer-discount' },
      { field: 'unitCount', reason: 'unit-count' },
      { field: 'time', reason: 'unread' },
      { field: 'lines.1.amountCents', reason: 'unread' },
      { field: 'lines.0.amountCents', reason: 'line-mismatch' },
      { field: 'lines.2.amountCents', reason: 'line-mismatch' },
    ];
    expect(codes(input(flags, { manual: true }))).toEqual([
      'manual',
      'line-mismatch',
      'unread',
      'unit-count',
      'footer-discount',
      'qr-tax-id',
      'qr-number',
      'qr-total',
      'old-date',
      'no-tax-id',
    ]);
  });

  it('lo que falta se dice una vez: sin comercio, sus datos sin leer no suman otro motivo', () => {
    const flags: Flag[] = [
      { field: 'store.tradeName', reason: 'unread' },
      { field: 'store.taxId', reason: 'unread' },
      { field: 'date', reason: 'unread' },
      { field: 'totalCents', reason: 'unread' },
      { field: 'store', reason: 'missing' },
      { field: 'date', reason: 'missing' },
      { field: 'totalCents', reason: 'missing' },
    ];
    expect(codes(input(flags, { date: null }))).toEqual([
      'missing-store',
      'missing-date',
      'missing-total',
    ]);
  });

  it('receipt-upload-E39: una fecha posterior a hoy es futura; la fecha la corrigió el QR', () => {
    const flags: Flag[] = [
      { field: 'date', reason: 'doubtful-date' },
      { field: 'date', reason: 'per-qr' },
    ];
    expect(codes(input(flags, { date: '2027-12-08' }))).toEqual(['qr-date', 'future-date']);
  });
});
