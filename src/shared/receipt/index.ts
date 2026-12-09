// Los controles de un ticket leído (02 · R3, R4), los mismos en el servidor y en la revisión: cada
// renglón, las unidades, los descuentos del pie, lo indispensable, la fecha dudosa y el cierre; y,
// después, los renglones juntados en ítems. Un ticket que pasa todo «cierra» y se guarda solo
// (R3.7). También lo pagado y el ahorro de una compra (04 · R1.2, R1.3).
import type { Flag, ReadLine, ReadPurchase } from '../contracts/receipt-reader.ts';
import { sumCents } from '../money/index.ts';
import { type Discount, splitFooterDiscounts } from './footer.ts';
import { lineMatches, unitsMatch } from './lines.ts';
import { mergeLines, type ReceiptItem } from './merge.ts';

export { type Discount, splitFooterDiscounts } from './footer.ts';
export { branchText, storeText } from './labels.ts';
export { lineMatches, unitsMatch } from './lines.ts';
export { mergeLines, type ReceiptItem } from './merge.ts';
export { paidAmounts, savingsOf } from './paid.ts';
export { applyQr } from './qr.ts';
export {
  type MissingField,
  missingFields,
  missingToSave,
  type ReasonInput,
  type ReviewReason,
  type ReviewReasonCode,
  reviewReasonCodes,
  reviewReasons,
} from './review.ts';

export type Balance = {
  // La suma de los importes de los renglones (no el subtotal impreso, que trae el redondeo).
  linesTotalCents: number;
  // Los de los renglones más los de la compra entera.
  discountsTotalCents: number;
  calculatedCents: number;
  // El total impreso menos lo calculado; sin total, no se sabe.
  differenceCents: number | null;
  isBalanced: boolean;
};

// El cierre (R3.3): los importes menos todos los descuentos dan el total, dentro de la tolerancia.
export function balanceOf(
  lines: readonly Pick<ReadLine, 'amountCents' | 'discounts'>[],
  purchaseDiscounts: readonly Discount[],
  totalCents: number | null,
  toleranceCents: number,
): Balance {
  const linesTotalCents = sumCents(lines.map((line) => line.amountCents ?? 0));
  const discountsTotalCents = sumCents(
    [...lines.flatMap((line) => line.discounts), ...purchaseDiscounts].map(
      (discount) => discount.amountCents ?? 0,
    ),
  );
  const calculatedCents = linesTotalCents - discountsTotalCents;
  const differenceCents = totalCents === null ? null : totalCents - calculatedCents;
  return {
    linesTotalCents,
    discountsTotalCents,
    calculatedCents,
    differenceCents,
    isBalanced: differenceCents !== null && Math.abs(differenceCents) <= toleranceCents,
  };
}

// Una fecha posterior a hoy o de más de un año atrás (R3.8).
export function isDoubtfulDate(date: string, today: string): boolean {
  const yearAgo = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  return date > today || date < yearAgo;
}

export type CheckOptions = { toleranceCents: number; today: string };

export type CheckResult = {
  // Lo marcado al leer más lo que no pasó un control.
  flags: Flag[];
  items: ReceiptItem[];
  purchaseDiscounts: Discount[];
  balance: Balance;
  // Pasa todos los controles: se guarda solo (R3.7).
  closes: boolean;
};

// Sin comercio (ni CUIT ni nombre), sin fecha o sin total no se guarda solo (R3.5).
function missing(read: ReadPurchase): Flag[] {
  const fields = [
    ['store', read.store.tradeName === null && read.store.taxId === null],
    ['date', read.date === null],
    ['totalCents', read.totalCents === null],
  ] as const;
  return fields.filter(([, absent]) => absent).map(([field]) => ({ field, reason: 'missing' }));
}

export function checkPurchase(read: ReadPurchase, options: CheckOptions): CheckResult {
  const { purchaseDiscounts, mismatched } = splitFooterDiscounts(read.lines, read.footerDiscounts);
  const balance = balanceOf(read.lines, purchaseDiscounts, read.totalCents, options.toleranceCents);
  const flags: Flag[] = [
    ...read.flags,
    ...read.lines.flatMap((line, index) =>
      lineMatches(line)
        ? []
        : [{ field: `lines.${index}.amountCents`, reason: 'line-mismatch' as const }],
    ),
    ...(unitsMatch(read.lines, read.unitCount)
      ? []
      : [{ field: 'unitCount', reason: 'unit-count' as const }]),
    ...mismatched.map((index) => ({
      field: `footerDiscounts.${index}.amountCents`,
      reason: 'footer-discount' as const,
    })),
    ...missing(read),
    ...(read.date !== null && isDoubtfulDate(read.date, options.today)
      ? [{ field: 'date', reason: 'doubtful-date' as const }]
      : []),
    ...(balance.differenceCents !== null && !balance.isBalanced
      ? [{ field: 'totalCents', reason: 'not-balanced' as const }]
      : []),
  ];
  return {
    flags,
    items: mergeLines(read.lines),
    purchaseDiscounts,
    balance,
    closes: flags.length === 0,
  };
}
