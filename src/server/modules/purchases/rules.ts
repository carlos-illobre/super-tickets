// Lo que decide el módulo de las compras, sin tecnología: qué se guarda de una compra leída (04 ·
// R1.1, R1.2) y cómo se arma su detalle con lo pagado, el ahorro y la marca «no cierra por», que se
// calcula siempre con la tolerancia vigente (R1.4).
import type { Chain, PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import {
  balanceOf,
  checkPurchase,
  type Discount,
  lineMatches,
  paidAmounts,
  type ReceiptItem,
  savingsOf,
} from '@super-tickets/shared/receipt';

// Lo que guarda una compra leída que ya pasó los controles: sus ítems con los renglones juntados y
// los descuentos que son de la compra entera.
export function purchaseOf(read: ReadPurchase, toleranceCents: number) {
  const { items, purchaseDiscounts, balance } = checkPurchase(read, {
    toleranceCents,
    today: read.date as string,
  });
  return { items, purchaseDiscounts: known(purchaseDiscounts), balance };
}

// Los descuentos sin importe leído no se guardan: una compra que cierra no tiene ninguno.
const known = (discounts: readonly Discount[]) =>
  discounts.map((discount) => ({
    name: discount.name,
    amountCents: discount.amountCents as number,
  }));

export const itemDiscounts = (item: ReceiptItem) => known(item.discounts);

// «no cierra por $ X», o nulo si cierra con la tolerancia vigente.
export const notBalancedBy = (difference: {
  differenceCents: number | null;
  isBalanced: boolean;
}) => (difference.isBalanced ? null : Math.abs(difference.differenceCents as number));

export type DetailItem = {
  productId: string;
  productName: string;
  description: string | null;
  code: string | null;
  quantityMilli: number | null;
  unit: 'unit' | 'kg';
  unitPriceCents: number | null;
  amountCents: number;
  mergedLineCount: number;
  discounts: { name: string | null; amountCents: number }[];
};

export type DetailInput = {
  id: string;
  version: number;
  storeId: string;
  store: Chain;
  branch: string | null;
  date: string;
  time: string | null;
  receiptNumber: string | null;
  totalCents: number;
  items: DetailItem[];
  purchaseDiscounts: { name: string | null; amountCents: number }[];
  copyCount: number;
};

export function detailOf(input: DetailInput, toleranceCents: number): PurchaseDetail {
  const { items, purchaseDiscounts } = input;
  const paid = paidAmounts(items, purchaseDiscounts);
  const balance = balanceOf(items, purchaseDiscounts, input.totalCents, toleranceCents);
  return {
    ...input,
    items: items.map(({ mergedLineCount, ...item }, index) => ({
      ...item,
      paidCents: paid[index] as number,
      flagged: !lineMatches(item, mergedLineCount),
    })),
    linesTotalCents: balance.linesTotalCents,
    savingsCents: savingsOf(items, purchaseDiscounts),
    notBalancedByCents: notBalancedBy(balance),
  };
}
