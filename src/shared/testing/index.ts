// El ticket de Diarco Barrio del 06/12/2026 ya leído y convertido (02, los ejemplos), para las
// pruebas de lo compartido, del servidor y de la aplicación: cierra, con 6 renglones, 2 descuentos en
// el pie que resumen los de los renglones y un total de $ 77.082,15.
import type { ReadLine, ReadPurchase } from '../contracts/receipt-reader.ts';

const wallets = '15% Billeteras Virtuales';
const beef = '15% En Cortes de Carne Vacuna Seleccionada';

// Un renglón que da, con lo que la prueba cambie.
export const line = (change: Partial<ReadLine>): ReadLine => ({
  description: 'Renglón',
  code: null,
  codeKind: null,
  quantityMilli: 1000,
  unit: 'unit',
  unitPriceCents: 100,
  amountCents: 100,
  discounts: [],
  cleanName: null,
  ...change,
});

const lines: ReadLine[] = [
  line({
    description: 'Cacao Nesquik 800 Gr',
    code: '8445291121904',
    codeKind: 'barcode',
    unitPriceCents: 1_315_875,
    amountCents: 1_315_875,
    discounts: [{ name: wallets, amountCents: 197_381 }],
  }),
  line({
    description: 'Bife De Chorizo En Trozo x Kg',
    code: '17637',
    codeKind: 'internal',
    quantityMilli: 1095,
    unit: 'kg',
    unitPriceCents: 2_549_900,
    amountCents: 2_792_141,
    discounts: [{ name: beef, amountCents: 418_822 }],
  }),
  line({
    description: 'Bife De Chorizo En Trozo x Kg',
    code: '17637',
    codeKind: 'internal',
    quantityMilli: 965,
    unit: 'kg',
    unitPriceCents: 2_549_900,
    amountCents: 2_460_654,
    discounts: [{ name: beef, amountCents: 369_098 }],
  }),
  line({
    description: 'Gaseosa Coca Cola 2.25 Lt',
    code: '7790895000997',
    codeKind: 'barcode',
    quantityMilli: 2000,
    unitPriceCents: 449_900,
    amountCents: 899_800,
  }),
  line({
    description: 'Leche LS Ultra Entera Fortificada c/ vitaminas 3 Sachet 1L',
    code: '7790742348302',
    codeKind: 'barcode',
    quantityMilli: 3000,
    unitPriceCents: 259_787,
    amountCents: 779_361,
    discounts: [{ name: wallets, amountCents: 116_904 }],
  }),
  line({
    description: 'Papel Higienico Okey Max 6x80 mts LP',
    code: '7798182430182',
    codeKind: 'barcode',
    unitPriceCents: 661_870,
    amountCents: 661_870,
    discounts: [{ name: wallets, amountCents: 99_281 }],
  }),
];

export const diarcoRead: ReadPurchase = {
  store: { tradeName: 'Diarco Barrio', taxId: '30607371799' },
  branch: { number: '383', address: 'Av. San Martín 546' },
  date: '2026-12-06',
  time: '18:54',
  receiptNumber: '02809-00202637',
  lines,
  footerDiscounts: [
    { name: wallets, amountCents: 413_566 },
    { name: '15% En Cortes de Carne Vacuna Selecc', amountCents: 787_920 },
  ],
  subtotalCents: 8_909_700,
  totalCents: 7_708_215,
  unitCount: 9,
  flags: [],
};
