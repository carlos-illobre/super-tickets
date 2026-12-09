// La transcripción del ticket de Diarco Barrio del 06/12/2026 (02, los ejemplos), tal como la
// devolvería un lector que lee bien: el texto impreso, sin convertir.
import type { Transcript } from '@supermercado/shared/contracts/receipt-reader';

const wallets = '15% Billeteras Virtuales';
const beef = '15% En Cortes de Carne Vacuna Seleccionada';

export const diarcoTranscript: Transcript = {
  notAReceipt: false,
  store: { tradeName: 'Diarco Barrio', taxId: '30-60737179-9' },
  branch: { number: '383', address: 'Av. San Martín 546' },
  date: '06/12/2026',
  time: '18:54:54',
  receiptNumber: '02809-00202637',
  lines: [
    {
      description: 'Cacao Nesquik 800 Gr',
      code: '8445291121904',
      quantity: '1',
      byWeight: false,
      unitPrice: '13158,75',
      amount: '13158,75',
      discounts: [{ name: wallets, amount: '1973.81-' }],
      cleanName: 'Cacao en polvo Nesquik 800 g',
    },
    {
      description: 'Bife De Chorizo En Trozo x Kg',
      code: '17637',
      quantity: '1,095',
      byWeight: true,
      unitPrice: '25499,00',
      amount: '27921,41',
      discounts: [{ name: beef, amount: '4188.22-' }],
      cleanName: 'Bife de chorizo en trozo',
    },
    {
      description: 'Bife De Chorizo En Trozo x Kg',
      code: '17637',
      quantity: '0,965',
      byWeight: true,
      unitPrice: '25499,00',
      amount: '24606,54',
      discounts: [{ name: beef, amount: '3690.98-' }],
      cleanName: 'Bife de chorizo en trozo',
    },
    {
      description: 'Gaseosa Coca Cola 2.25 Lt',
      code: '7790895000997',
      quantity: '2',
      byWeight: false,
      unitPrice: '4499,00',
      amount: '8998,00',
      discounts: [],
      cleanName: 'Gaseosa Coca-Cola 2,25 L',
    },
    {
      description: 'Leche LS Ultra Entera Fortificada c/ vitaminas 3 Sachet 1L',
      code: '7790742348302',
      quantity: '3',
      byWeight: false,
      unitPrice: '2597,87',
      amount: '7793,61',
      discounts: [{ name: wallets, amount: '1169.04-' }],
      cleanName: 'Leche La Serenísima entera ultra 1 L',
    },
    {
      description: 'Papel Higienico Okey Max 6x80 mts LP',
      code: '7798182430182',
      quantity: '1',
      byWeight: false,
      unitPrice: '6618,70',
      amount: '6618,70',
      discounts: [{ name: wallets, amount: '992.81-' }],
      cleanName: 'Papel higiénico Okey Max 6 x 80 m',
    },
  ],
  footerDiscounts: [
    { name: wallets, amount: '4135,66' },
    { name: '15% En Cortes de Carne Vacuna Selecc', amount: '7879,20' },
  ],
  subtotal: '89.097,00',
  total: '77.082,15',
  unitCount: '9',
};
