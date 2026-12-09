// Lo pagado y el ahorro (04 · R1.2, R1.3): cada ítem paga su importe menos sus descuentos y menos su
// parte de los descuentos sobre la compra entera, repartidos en proporción al importe sin perder
// centavos. Un ítem en negativo (una devolución) no se lleva parte.
import { splitCents, sumCents } from '../money/index.ts';
import type { Discount } from './footer.ts';

type Paying = { amountCents: number | null; discounts: readonly Discount[] };

const total = (discounts: readonly Discount[]) =>
  sumCents(discounts.map((discount) => discount.amountCents ?? 0));

export function paidAmounts(
  items: readonly Paying[],
  purchaseDiscounts: readonly Discount[],
): number[] {
  const amounts = items.map((item) => item.amountCents ?? 0);
  const shares = splitCents(
    total(purchaseDiscounts),
    amounts.map((amount) => Math.max(0, amount)),
  );
  return items.map(
    (item, index) => (amounts[index] as number) - total(item.discounts) - (shares[index] as number),
  );
}

export const savingsOf = (items: readonly Paying[], purchaseDiscounts: readonly Discount[]) =>
  sumCents(items.map((item) => total(item.discounts))) + total(purchaseDiscounts);
