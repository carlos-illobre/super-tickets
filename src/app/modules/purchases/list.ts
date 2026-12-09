// Cómo se ve la lista de las compras de un mes (04 · pantalla 1, R2; maqueta 3), sin tecnología: el
// mes con cuántas compras y su total, si se puede ir al anterior o al siguiente, y cada compra con su
// cadena, su sucursal, la marca «no cierra», el total y cuándo.
import type { PurchasesMonth } from '@supermercado/shared/contracts/purchases';
import { formatListDate, formatMoney, formatMonth, formatTime } from '@supermercado/shared/format';
import { texts } from './texts.ts';

export type PurchaseRowView = {
  id: string;
  store: string;
  initial: string;
  // Uno de los 8 colores de la paleta (05 · R1.6).
  color: number;
  branch: string;
  notBalanced: string | null;
  total: string;
  // «06/12 · 18:54».
  when: string;
};

export type MonthView = {
  // «Diciembre 2026».
  title: string;
  // «8 compras · $ 412.300,00».
  summary: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  rows: PurchaseRowView[];
  // «No hay compras en noviembre 2026», si el mes no tiene ninguna (R2.3).
  empty: string | null;
};

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function monthView(data: PurchasesMonth): MonthView {
  const month = formatMonth(data.month);
  return {
    title: capitalized(month),
    summary: `${texts.purchaseCount(data.count)} · ${formatMoney(data.totalCents)}`,
    canGoPrevious: data.firstMonth !== null && data.month > data.firstMonth,
    canGoNext: !data.isCurrent,
    rows: data.purchases.map((purchase) => ({
      id: purchase.id,
      store: purchase.store.name,
      initial: purchase.store.initial,
      color: purchase.store.color,
      branch: purchase.branch ?? texts.noBranch,
      notBalanced:
        purchase.notBalancedByCents === null
          ? null
          : texts.notBalanced(formatMoney(purchase.notBalancedByCents)),
      total: formatMoney(purchase.totalCents),
      when: [formatListDate(purchase.date, data.today), purchase.time && formatTime(purchase.time)]
        .filter((part) => part !== null)
        .join(' · '),
    })),
    empty: data.count === 0 ? texts.emptyMonth(month) : null,
  };
}
