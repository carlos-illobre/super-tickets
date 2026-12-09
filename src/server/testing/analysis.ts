// Lo que comparten las pruebas del análisis: el servidor de las compras y noviembre para comparar.
import { diarcoRead, type purchasesServer } from './purchases.ts';

export type Tools = Awaited<ReturnType<typeof purchasesServer>>;

// Noviembre: solo el cacao a $ 12.000 y la leche a $ 7.200 por 3.
export const novemberRead = () => {
  const read = diarcoRead();
  const [cocoa, , , , milk] = read.lines;
  return {
    ...read,
    date: '2026-11-06',
    receiptNumber: '02809-00100000',
    totalCents: 1_920_000,
    lines: [
      { ...cocoa, amountCents: 1_200_000, unitPriceCents: 1_200_000, discounts: [] },
      { ...milk, amountCents: 720_000, unitPriceCents: 240_000, discounts: [] },
    ],
    footerDiscounts: [],
  } as ReturnType<typeof diarcoRead>;
};
