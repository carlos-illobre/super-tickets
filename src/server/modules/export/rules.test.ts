// Las hojas de la planilla sin el servidor (09 · R1.2, R1.3): lo que no tiene la compra de Diarco
// (sin hora, sin CUIT, sin sucursal ni número, un renglón por unidad, un descuento sin nombre) queda
// vacío o dice lo que hay.
import { describe, expect, it } from 'vitest';
import type { ExportPurchase } from '../purchases/index.ts';
import { sheetsOf } from './rules.ts';

const purchase: ExportPurchase = {
  id: 'p1',
  version: 1,
  storeId: 's1',
  store: { name: 'Verdulería', logo: null, initial: 'V', color: 2 },
  taxId: null,
  branch: null,
  date: '2026-12-07',
  time: null,
  receiptNumber: null,
  totalCents: 150_000,
  items: [
    {
      productId: 'x',
      productName: 'Tomate',
      description: null,
      code: null,
      quantityMilli: null,
      unit: 'unit',
      unitPriceCents: null,
      amountCents: 150_000,
      discounts: [{ name: null, amountCents: 10_000 }],
      paidCents: 140_000,
      flagged: false,
    },
  ],
  purchaseDiscounts: [],
  linesTotalCents: 150_000,
  savingsCents: 10_000,
  notBalancedByCents: null,
  copyCount: 0,
};

describe('las hojas', () => {
  it('lo que no está queda vacío; la unidad dice «un.» y un descuento sin nombre, su importe', () => {
    const [compras, items] = sheetsOf([purchase]);
    expect(compras?.rows[0]).toEqual([
      { kind: 'date', value: '2026-12-07' },
      null,
      { kind: 'text', value: 'Verdulería' },
      null,
      null,
      null,
      { kind: 'number', value: 1500, format: '#,##0.00' },
      { kind: 'number', value: 100, format: '#,##0.00' },
      null,
    ]);
    expect(items?.rows[0]?.slice(4)).toEqual([
      { kind: 'text', value: 'Tomate' },
      null,
      null,
      null,
      { kind: 'text', value: 'un.' },
      null,
      { kind: 'number', value: 1500, format: '#,##0.00' },
      { kind: 'number', value: 100, format: '#,##0.00' },
      { kind: 'text', value: '−100,00' },
      { kind: 'number', value: 1400, format: '#,##0.00' },
    ]);
  });

  it('un ítem sin descuentos deja vacías sus dos columnas', () => {
    const plain = {
      ...purchase,
      items: [{ ...purchase.items[0], discounts: [] }],
    } as ExportPurchase;
    expect(sheetsOf([plain])[1]?.rows[0]?.slice(11, 13)).toEqual([null, null]);
  });
});
