// El QR manda (02 · R2.2): si no coincide con lo leído en el CUIT, la fecha, el número o el total,
// vale el del QR y el dato queda marcado «según el QR» (y ya no como sin leer).
import type { Flag, ReadPurchase } from '../contracts/receipt-reader.ts';
import type { FiscalQr } from '../fiscal-qr/index.ts';

export function applyQr(read: ReadPurchase, qr: FiscalQr | null): ReadPurchase {
  if (qr === null) return read;
  const pairs = [
    ['store.taxId', read.store.taxId, qr.taxId],
    ['date', read.date, qr.date],
    ['receiptNumber', read.receiptNumber, qr.receiptNumber],
    ['totalCents', read.totalCents, qr.totalCents],
  ] as const;
  const fixed = new Set(pairs.filter(([, value, per]) => value !== per).map(([field]) => field));
  if (fixed.size === 0) return read;
  const flags: Flag[] = [
    ...read.flags.filter((flag) => !fixed.has(flag.field as never)),
    ...[...fixed].map((field) => ({ field, reason: 'per-qr' as const })),
  ];
  return {
    ...read,
    store: { ...read.store, taxId: qr.taxId },
    date: qr.date,
    receiptNumber: qr.receiptNumber,
    totalCents: qr.totalCents,
    flags,
  };
}
