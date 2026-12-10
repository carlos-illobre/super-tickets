// Cómo se ve el detalle de una compra (04 · R3.1; maqueta 3), sin tecnología: los datos del ticket,
// cada ítem con su renglón y lo pagado, los descuentos y los totales, ya escritos y con su lugar
// para corregirlos.
import type {
  Chain,
  PurchaseDetail,
  PurchaseItem,
} from '@super-tickets/shared/contracts/purchases';
import {
  formatDate,
  formatDiscount,
  formatListDate,
  formatMoney,
  formatQuantity,
  formatTime,
} from '@super-tickets/shared/format';
import { amountOf } from '@super-tickets/shared/quantity';
import type { FieldName } from '../receipt-upload/review/index.ts';
import { texts } from './texts.ts';

export type Fact = { label: string; value: string };
// Un dato suelto, que se toca para corregirlo (R4.1). El comercio lleva su marca chica al lado
// (05 · R1.6).
export type FieldFact = Fact & { field: 'store' | FieldName; mark?: Chain };
export type DiscountLine = { name: string; amount: string };

export type ItemView = {
  // Adónde lleva el renglón, como en la revisión.
  target: string;
  name: string;
  // Tocar el nombre lleva al producto (R3.3).
  productId: string;
  // «Cacao Nesquik 800 Gr · 8445291121904».
  detail: string;
  // «1 un. × $ 13.158,75».
  line: string;
  amount: string;
  discounts: DiscountLine[];
  paid: string;
  flagged: boolean;
  // «1 un. × $ 10,00 da $ 10,00, no $ 15,00.», si el renglón no da (02 · R3.4).
  mismatch: string | null;
};

export type PurchaseView = {
  // «Diarco Barrio · 06/12».
  title: string;
  facts: FieldFact[];
  itemsTitle: string;
  items: ItemView[];
  // Con su lugar, para corregirlo.
  purchaseDiscounts: (DiscountLine & { index: number })[];
  // Los importes y el ahorro; el total va aparte, porque se corrige.
  totals: Fact[];
  total: { value: string; empty: false; tag: null };
  // «no cierra por $ 300,00», o nada si cierra (R1.4).
  notBalanced: string | null;
  copyCount: number;
  // La confirmación de «Borrar compra» (R5.1).
  removeQuestion: string;
};

const discountLine = (discount: { name: string | null; amountCents: number }): DiscountLine => ({
  name: discount.name ?? texts.discount,
  amount: formatDiscount(discount.amountCents),
});

function itemView(item: PurchaseItem, index: number): ItemView {
  const quantity =
    item.quantityMilli === null ? texts.unread : formatQuantity(item.quantityMilli, item.unit);
  const price = item.unitPriceCents === null ? texts.unread : formatMoney(item.unitPriceCents);
  const line = `${quantity} × ${price}`;
  const amount = formatMoney(item.amountCents);
  return {
    target: `it-${index}`,
    name: item.productName,
    productId: item.productId,
    detail: [item.description, item.code ?? texts.noCode]
      .filter((part) => part !== null)
      .join(' · '),
    line,
    amount,
    discounts: item.discounts.map(discountLine),
    paid: formatMoney(item.paidCents),
    flagged: item.flagged,
    // Un renglón marcado tiene cantidad y precio: lo que no se leyó no se controla.
    mismatch: item.flagged
      ? texts.lineMismatch(
          line,
          formatMoney(amountOf(item.quantityMilli as number, item.unitPriceCents as number)),
          amount,
        )
      : null,
  };
}

export function purchaseView(detail: PurchaseDetail, today: string): PurchaseView {
  return {
    title: `${detail.store.name} · ${formatListDate(detail.date, today)}`,
    facts: [
      { field: 'store', label: texts.store, value: detail.store.name, mark: detail.store },
      { field: 'branch', label: texts.branch, value: detail.branch ?? texts.noBranch },
      { field: 'date', label: texts.date, value: formatDate(detail.date) },
      {
        field: 'time',
        label: texts.time,
        value: detail.time === null ? texts.noTime : formatTime(detail.time),
      },
      {
        field: 'receiptNumber',
        label: texts.receiptNumber,
        value: detail.receiptNumber ?? texts.noNumber,
      },
    ],
    itemsTitle: texts.products(detail.items.length),
    items: detail.items.map(itemView),
    purchaseDiscounts: detail.purchaseDiscounts.map((discount, index) => ({
      ...discountLine(discount),
      index,
    })),
    totals: [
      { label: texts.amounts, value: formatMoney(detail.linesTotalCents) },
      { label: texts.savings, value: formatDiscount(detail.savingsCents) },
    ],
    total: { value: formatMoney(detail.totalCents), empty: false, tag: null },
    notBalanced:
      detail.notBalancedByCents === null
        ? null
        : texts.notBalanced(formatMoney(detail.notBalancedByCents)),
    copyCount: detail.copyCount,
    removeQuestion: texts.removeQuestion(
      detail.store.name,
      formatListDate(detail.date, today),
      formatMoney(detail.totalCents),
    ),
  };
}
