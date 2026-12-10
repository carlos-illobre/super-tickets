// Las dos hojas de la planilla (09 · R1.2–R1.4; diseño de export), sin tecnología: «Compras», un
// renglón por compra, y «Ítems», un renglón por ítem en el orden de sus compras. Los importes en
// pesos y las cantidades como números, las fechas y las horas como fechas y horas; lo demás, texto.
import type { Cell, Sheet } from '@carlos-illobre/spreadsheet';
import { formatDiscount } from '@super-tickets/shared/format';
import { formatTaxId } from '@super-tickets/shared/tax-id';
import type { ExportPurchase } from '../purchases/index.ts';

type Item = ExportPurchase['items'][number];

const pesos = (cents: number | null): Cell =>
  cents === null ? null : { kind: 'number', value: cents / 100, format: '#,##0.00' };
const quantity = (milli: number | null): Cell =>
  milli === null ? null : { kind: 'number', value: milli / 1000, format: '0.###' };
const text = (value: string | null): Cell => (value === null ? null : { kind: 'text', value });
const date = (value: string): Cell => ({ kind: 'date', value });
const time = (value: string | null): Cell => (value === null ? null : { kind: 'time', value });

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

// «15 % Billeteras Virtuales −1.973,81; …»: el nombre (si lo tiene) y el importe de cada uno.
const discountDetail = (discounts: Item['discounts']) =>
  discounts
    .map(({ name, amountCents }) =>
      [name, formatDiscount(amountCents).replace('$ ', '')].filter(Boolean).join(' '),
    )
    .join('; ');

export const purchaseColumns = [
  'Fecha',
  'Hora',
  'Comercio',
  'CUIT',
  'Sucursal',
  'Comprobante',
  'Total',
  'Ahorro',
  'No cierra por',
];

const purchaseRow = (purchase: ExportPurchase): Cell[] => [
  date(purchase.date),
  time(purchase.time),
  text(purchase.store.name),
  text(purchase.taxId === null ? null : formatTaxId(purchase.taxId)),
  text(purchase.branch),
  text(purchase.receiptNumber),
  pesos(purchase.totalCents),
  pesos(purchase.savingsCents),
  pesos(purchase.notBalancedByCents),
];

export const itemColumns = [
  'Fecha',
  'Comercio',
  'Sucursal',
  'Comprobante',
  'Producto',
  'Descripción',
  'Código',
  'Cantidad',
  'Unidad',
  'Precio unitario',
  'Importe',
  'Descuentos',
  'Detalle de los descuentos',
  'Pagado',
];

const itemRow = (purchase: ExportPurchase, item: Item): Cell[] => [
  date(purchase.date),
  text(purchase.store.name),
  text(purchase.branch),
  text(purchase.receiptNumber),
  text(item.productName),
  text(item.description),
  text(item.code),
  quantity(item.quantityMilli),
  text(item.unit === 'kg' ? 'kg' : 'un.'),
  pesos(item.unitPriceCents),
  pesos(item.amountCents),
  item.discounts.length === 0 ? null : pesos(sum(item.discounts.map((each) => each.amountCents))),
  item.discounts.length === 0 ? null : text(discountDetail(item.discounts)),
  pesos(item.paidCents),
];

export const sheetsOf = (purchases: readonly ExportPurchase[]): Sheet[] => [
  { name: 'Compras', columns: purchaseColumns, rows: purchases.map(purchaseRow) },
  {
    name: 'Ítems',
    columns: itemColumns,
    rows: purchases.flatMap((purchase) => purchase.items.map((item) => itemRow(purchase, item))),
  },
];

// «super-tickets-2026-12-08.xlsx» (R1.1).
export const fileName = (today: string) => `super-tickets-${today}.xlsx`;
