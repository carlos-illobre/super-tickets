// Cómo se ve la revisión de un ticket (03 · pantalla 3, R4.2; maqueta 3), sin tecnología: arriba la
// cuenta completa con la línea de por qué está ahí y las etiquetas que llevan a cada dato; después los
// datos, los renglones con lo marcado, los descuentos sobre la compra entera y los totales. Se arma
// de nuevo con cada corrección, con los mismos controles que el servidor (src/shared/receipt).
import type { Flag, ReadLine } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import { formatDiscount, formatMoney, formatQuantity } from '@super-tickets/shared/format';
import { amountOf } from '@super-tickets/shared/quantity';
import {
  type Balance,
  checkPurchase,
  paidAmounts,
  splitFooterDiscounts,
} from '@super-tickets/shared/receipt';
import { type Fact, factsOf, flagsAt, targetOf } from './facts.ts';
import { reviewTexts as texts } from './texts.ts';

export type Chip = { label: string; target: string; neutral: boolean };
export type Amount = { label: string; value: string; sum: boolean };
export type DiscountLine = { name: string; amount: string };

export type LineView = {
  target: string;
  name: string;
  // «Cacao Nesquik 800 Gr · 8445291121904».
  detail: string;
  // «1 un. × $ 13.158,75».
  line: string;
  amount: string;
  discounts: DiscountLine[];
  flagged: boolean;
  // Cantidad por precio no da el importe.
  mismatch: string | null;
  unread: boolean;
  paid: string;
};

export type ReviewView = {
  title: string;
  // Verde solo si no queda nada marcado (maqueta 3, decisión 4).
  clean: boolean;
  account: Amount[];
  why: string | null;
  chips: Chip[];
  facts: Fact[];
  lines: LineView[];
  // Con el lugar de cada uno en el pie, para corregirlo.
  purchaseDiscounts: (DiscountLine & { index: number })[];
  totals: Amount[];
  total: { value: string; empty: boolean; tag: string | null };
};

const money = (cents: number | null) => (cents === null ? texts.unreadValue : formatMoney(cents));

function titleOf(balance: Balance, closes: boolean) {
  if (balance.differenceCents === null) return texts.noTotal;
  if (!balance.isBalanced) return texts.notBalanced(formatMoney(Math.abs(balance.differenceCents)));
  return closes ? texts.closes : texts.balanced;
}

const has = (flags: readonly Flag[], field: string, reason: Flag['reason']) =>
  flagsAt(flags, field).some((flag) => flag.reason === reason);

function whyOf(flags: readonly Flag[], date: string | null, today: string) {
  if (has(flags, 'date', 'per-qr')) return texts.qrDate;
  if (has(flags, 'date', 'doubtful-date'))
    return (date as string) > today ? texts.futureDate : texts.oldDate;
  return null;
}

// Lo dudoso que no tiene etiqueta propia, por lugar: cada renglón, la hora, el número, la sucursal…
// (la fecha y el total tienen la suya).
const ownChips = /^(date|totalCents)$/;
const placeOf = (field: string) => /^(lines\.\d+|[^.]+)/.exec(field)?.[0] as string;
const sections: Record<string, string> = {
  unitCount: 'sec-lines',
  footerDiscounts: 'sec-discounts',
};
const placeTarget = (place: string) =>
  place.startsWith('lines.') ? `it-${place.slice(6)}` : (sections[place] ?? targetOf(place));

function doubtful(flags: readonly Flag[]): Chip[] {
  const places = [...new Set(flags.map((flag) => placeOf(flag.field)))].filter(
    (place) => !ownChips.test(place),
  );
  if (places.length === 0) return [];
  return [
    {
      label: texts.doubtful(places.length),
      target: placeTarget(places[0] as string),
      neutral: false,
    },
  ];
}

function chipsOf(draft: ReviewDraft, flags: readonly Flag[]): Chip[] {
  const chip = (label: string, field: string, neutral = false) => [
    { label, target: targetOf(field), neutral },
  ];
  return [
    ...doubtful(flags.filter((flag) => !['missing', 'no-tax-id'].includes(flag.reason))),
    ...(has(flags, 'store', 'missing') ? chip(texts.noStore, 'store') : []),
    ...(has(flags, 'store', 'no-tax-id') ? chip(texts.noTaxIdStore, 'store') : []),
    ...(draft.date === null
      ? chip(texts.noDate, 'date')
      : flagsAt(flags, 'date').length > 0
        ? chip(texts.checkDate, 'date')
        : []),
    ...(draft.totalCents === null
      ? chip(texts.noTotal, 'totalCents')
      : has(flags, 'totalCents', 'per-qr')
        ? chip(texts.checkTotal, 'totalCents')
        : []),
    ...(draft.branch.number === null && draft.branch.address === null
      ? chip(texts.noBranch, 'branch', true)
      : []),
  ];
}

const discountLine = (discount: { name: string | null; amountCents: number | null }) => ({
  name: discount.name ?? texts.discount,
  amount: discount.amountCents === null ? texts.unreadValue : formatDiscount(discount.amountCents),
});

function lineView(line: ReadLine, index: number, flags: readonly Flag[], paid: number): LineView {
  const quantity =
    line.quantityMilli === null ? texts.unreadValue : formatQuantity(line.quantityMilli, line.unit);
  const text = `${quantity} × ${money(line.unitPriceCents)}`;
  const own = flagsAt(flags, `lines.${index}`);
  const mismatch = own.some((flag) => flag.reason === 'line-mismatch');
  return {
    target: `it-${index}`,
    name: line.cleanName ?? line.description ?? texts.newLine,
    detail: [line.description, line.code ?? texts.noCode].filter((p) => p !== null).join(' · '),
    line: text,
    amount: money(line.amountCents),
    discounts: line.discounts.map(discountLine),
    flagged: own.length > 0,
    mismatch: mismatch
      ? texts.lineMismatch(
          text,
          formatMoney(amountOf(line.quantityMilli as number, line.unitPriceCents as number)),
          money(line.amountCents),
        )
      : null,
    unread: own.some((flag) => flag.reason === 'unread'),
    paid: formatMoney(paid),
  };
}

export function reviewView(draft: ReviewDraft, toleranceCents: number, today: string): ReviewView {
  const { flags, balance, closes } = checkPurchase(draft, { toleranceCents, today });
  const { purchaseDiscounts, purchaseIndexes } = splitFooterDiscounts(
    draft.lines,
    draft.footerDiscounts,
  );
  const paid = paidAmounts(draft.lines, purchaseDiscounts);
  const qrTotal = has(flags, 'totalCents', 'per-qr');
  return {
    title: titleOf(balance, closes),
    clean: closes,
    account: [
      { label: texts.products, value: formatMoney(balance.linesTotalCents), sum: false },
      { label: texts.discounts, value: formatDiscount(balance.discountsTotalCents), sum: false },
      { label: texts.calculated, value: formatMoney(balance.calculatedCents), sum: true },
      {
        label: qrTotal ? texts.qrTotal : texts.readTotal,
        value: money(draft.totalCents),
        sum: false,
      },
      {
        label: texts.difference,
        value:
          balance.differenceCents === null
            ? texts.noDifference
            : formatMoney(Math.abs(balance.differenceCents)),
        sum: true,
      },
    ],
    why: whyOf(flags, draft.date, today),
    chips: chipsOf(draft, flags),
    facts: factsOf(draft, flags, today),
    lines: draft.lines.map((line, index) => lineView(line, index, flags, paid[index] as number)),
    purchaseDiscounts: purchaseDiscounts.map((discount, at) => ({
      ...discountLine(discount),
      index: purchaseIndexes[at] as number,
    })),
    totals: [
      { label: texts.amounts, value: formatMoney(balance.linesTotalCents), sum: false },
      { label: texts.savings, value: formatDiscount(balance.discountsTotalCents), sum: false },
    ],
    total: {
      value: money(draft.totalCents),
      empty: draft.totalCents === null,
      tag: qrTotal ? texts.perQr : draft.totalCents === null ? texts.flagged : null,
    },
  };
}
