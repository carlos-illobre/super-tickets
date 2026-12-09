// Por qué un ticket pasa por revisión (03 · R4.1), en el orden en que se dicen: el primero es el que
// muestra su tarjeta en Inicio («Para revisar: no cierra por $ 1.250,00», E16). Sale de las marcas de
// la compra leída y de sus controles (02 · R2.2, R3.1–R3.5, R3.8; 05 · R1.4).
import type { Flag, FlagReason, ReadPurchase } from '../contracts/receipt-reader.ts';

export const reviewReasonCodes = [
  'manual',
  'missing-store',
  'missing-date',
  'missing-total',
  'not-balanced',
  'line-mismatch',
  'unread',
  'unit-count',
  'footer-discount',
  'qr-tax-id',
  'qr-date',
  'qr-number',
  'qr-total',
  'future-date',
  'old-date',
  'no-tax-id',
] as const;
export type ReviewReasonCode = (typeof reviewReasonCodes)[number];

// `cents`: por cuánto no cierra.
export type ReviewReason = { code: ReviewReasonCode; cents: number | null };

export type ReasonInput = {
  flags: readonly Flag[];
  // La fecha leída, para saber si la dudosa es futura o vieja.
  date: string | null;
  today: string;
  differenceCents: number | null;
  // Se completa a mano después de una lectura fallida (02 · R5.1).
  manual: boolean;
};

const qrCodes: Record<string, ReviewReasonCode> = {
  'store.taxId': 'qr-tax-id',
  date: 'qr-date',
  receiptNumber: 'qr-number',
  totalCents: 'qr-total',
};

const missingCodes: Record<string, ReviewReasonCode> = {
  store: 'missing-store',
  date: 'missing-date',
  totalCents: 'missing-total',
};

// El dato al que pertenece una marca: «store.taxId» es del comercio; «lines.2.amountCents», de su
// renglón.
const groupOf = (field: string) => (field.startsWith('store') ? 'store' : field);

type Context = { missing: Set<string>; date: string | null; today: string };

// El motivo de cada clase de marca.
const byReason: Record<FlagReason, (flag: Flag, ctx: Context) => ReviewReasonCode | null> = {
  missing: (flag) => missingCodes[flag.field] as ReviewReasonCode,
  'per-qr': (flag) => qrCodes[flag.field] as ReviewReasonCode,
  // Lo que falta ya lo dice «falta…».
  unread: (flag, ctx) => (ctx.missing.has(groupOf(flag.field)) ? null : 'unread'),
  'doubtful-date': (_flag, ctx) => ((ctx.date as string) > ctx.today ? 'future-date' : 'old-date'),
  'line-mismatch': () => 'line-mismatch',
  'unit-count': () => 'unit-count',
  'footer-discount': () => 'footer-discount',
  'no-tax-id': () => 'no-tax-id',
  'not-balanced': () => 'not-balanced',
};

function codesOf({ flags, date, today }: ReasonInput): Set<ReviewReasonCode> {
  const missing = new Set(flags.filter((f) => f.reason === 'missing').map((f) => f.field));
  const ctx = { missing, date, today };
  const codes = flags.map((flag) => byReason[flag.reason](flag, ctx));
  return new Set(codes.filter((code) => code !== null));
}

export function reviewReasons(input: ReasonInput): ReviewReason[] {
  const codes = codesOf(input);
  if (input.manual) codes.add('manual');
  return reviewReasonCodes
    .filter((code) => codes.has(code))
    .map((code) => ({
      code,
      cents: code === 'not-balanced' ? Math.abs(input.differenceCents as number) : null,
    }));
}

// Lo que hace falta para guardar desde la revisión (03 · R4.4): el comercio, la fecha y el total; y
// cada importe de los renglones y de los descuentos, sin el que no hay compra que guardar.
export const missingFields = ['store', 'date', 'totalCents', 'amounts'] as const;
export type MissingField = (typeof missingFields)[number];

type Saving = Pick<ReadPurchase, 'store' | 'date' | 'totalCents' | 'lines' | 'footerDiscounts'>;

export function missingToSave(draft: Saving): MissingField[] {
  const amounts = [
    ...draft.lines.flatMap((line) => [
      line.amountCents,
      ...line.discounts.map((d) => d.amountCents),
    ]),
    ...draft.footerDiscounts.map((discount) => discount.amountCents),
  ];
  const absent: Record<MissingField, boolean> = {
    store: draft.store.tradeName === null && draft.store.taxId === null,
    date: draft.date === null,
    totalCents: draft.totalCents === null,
    amounts: amounts.some((amount) => amount === null),
  };
  return missingFields.filter((field) => absent[field]);
}
