// Cómo se ve el detalle de una compra (04 · R3.1; maqueta 3), sin tecnología: los datos del ticket,
// cada ítem con su renglón y lo pagado, los descuentos y los totales, ya escritos.
import type { PurchaseDetail, PurchaseItem } from '@supermercado/shared/contracts/purchases';
import {
  formatDate,
  formatDiscount,
  formatListDate,
  formatMoney,
  formatQuantity,
  formatTime,
} from '@supermercado/shared/format';
import { amountOf } from '@supermercado/shared/quantity';
import { texts } from './texts.ts';

export type Fact = { label: string; value: string };
export type DiscountLine = { name: string; amount: string };

export type ItemView = {
  key: string;
  name: string;
  // «Cacao Nesquik 800 Gr · 8445291121904».
  detail: string;
  // «1 un. × $ 13.158,75».
  line: string;
  amount: string;
  discounts: DiscountLine[];
  paid: string;
  // «1 un. × $ 10,00 da $ 10,00, no $ 15,00.», si el renglón no da (02 · R3.4).
  mismatch: string | null;
};

export type PurchaseView = {
  // «Diarco Barrio · 06/12».
  title: string;
  facts: Fact[];
  itemsTitle: string;
  items: ItemView[];
  purchaseDiscounts: DiscountLine[];
  totals: Fact[];
  // «no cierra por $ 300,00», o nada si cierra (R1.4).
  notBalanced: string | null;
  copyCount: number;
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
    key: `${index}`,
    name: item.productName,
    detail: [item.description, item.code ?? texts.noCode]
      .filter((part) => part !== null)
      .join(' · '),
    line,
    amount,
    discounts: item.discounts.map(discountLine),
    paid: formatMoney(item.paidCents),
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
      { label: texts.store, value: detail.store.name },
      { label: texts.branch, value: detail.branch ?? texts.noBranch },
      { label: texts.date, value: formatDate(detail.date) },
      { label: texts.time, value: detail.time === null ? texts.noTime : formatTime(detail.time) },
      { label: texts.receiptNumber, value: detail.receiptNumber ?? texts.noNumber },
    ],
    itemsTitle: texts.products(detail.items.length),
    items: detail.items.map(itemView),
    purchaseDiscounts: detail.purchaseDiscounts.map(discountLine),
    totals: [
      { label: texts.amounts, value: formatMoney(detail.linesTotalCents) },
      { label: texts.savings, value: formatDiscount(detail.savingsCents) },
      { label: texts.total, value: formatMoney(detail.totalCents) },
    ],
    notBalanced:
      detail.notBalancedByCents === null
        ? null
        : texts.notBalanced(formatMoney(detail.notBalancedByCents)),
    copyCount: detail.copyCount,
  };
}
