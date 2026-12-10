// Los tickets de las pruebas de Productos (06): compras de un solo ítem en Diarco, Coto y la
// panadería, cada una con su número, para armar la lista, la evolución del precio y unir.
import type { ReadLine, ReadPurchase } from '@super-tickets/shared/contracts/receipt-reader';
import { diarcoRead } from './purchases.ts';

export const stores = {
  diarco: { tradeName: 'Diarco Barrio', taxId: '30607371799' },
  coto: { tradeName: 'Coto', taxId: '30548083156' },
  bakery: { tradeName: 'Panadería La Espiga', taxId: '20123456786' },
};

let receipt = 0;

// Una compra de un solo renglón, de `quantityMilli` a `unitPriceCents`, en esa fecha.
export function oneLine(
  line: Partial<ReadLine>,
  {
    store = stores.diarco,
    date = '2026-12-06',
    quantityMilli = 1000,
    unitPriceCents = 100_000,
  } = {},
): ReadPurchase {
  receipt += 1;
  const amountCents = Math.round((quantityMilli * unitPriceCents) / 1000);
  return {
    ...diarcoRead(),
    store,
    date,
    time: '10:00',
    receiptNumber: `00001-${String(receipt).padStart(8, '0')}`,
    lines: [
      {
        description: null,
        code: null,
        codeKind: null,
        quantityMilli,
        unit: 'unit',
        unitPriceCents,
        amountCents,
        discounts: [],
        cleanName: null,
        ...line,
      },
    ],
    footerDiscounts: [],
    subtotalCents: amountCents,
    totalCents: amountCents,
    unitCount: null,
    flags: [],
  };
}

export const milk: Partial<ReadLine> = {
  description: 'LECHE LS ULTRA ENTERA 1L',
  code: '7790742348302',
  codeKind: 'barcode',
  cleanName: 'Leche La Serenísima entera ultra 1 L',
};

// El pan francés de la panadería, con el código 120 o con el 210 (06 · E09).
export const bread = (code: string): Partial<ReadLine> => ({
  description: 'PAN FRANCES X KG',
  code,
  codeKind: 'internal',
  unit: 'kg',
  cleanName: `Pan francés x kg (${code})`,
});
