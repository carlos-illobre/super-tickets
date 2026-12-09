// Cómo se ve lo que cuesta leer tickets (08 · R3; maqueta 3), sin tecnología: el título del mes, su
// gasto y cada lectura con cuándo, el lector, las imágenes, el tiempo, el costo y cómo terminó.
import type { ReadingCostsResponse, ReadingRow } from '@supermercado/shared/contracts/settings';
import {
  formatDollars,
  formatMoney,
  formatMonth,
  formatReadingCost,
} from '@supermercado/shared/format';
import { localDate, localTime, type Month } from '@supermercado/shared/time';
import { texts } from './texts.ts';

export type CostRow = {
  id: string;
  // Cómo terminó: «Para revisar», «No se pudo leer», «Descartado», «Compra borrada»; la que guardó
  // la compra, su comercio y su total: «Diarco Barrio · $ 77.082,15» (R3.3).
  title: string;
  // La compra que se abre al tocarla, si la tiene.
  purchaseId: string | null;
  // «08/12 21:02 · IA · 1 imagen · 4 s».
  detail: string;
  cost: string;
};

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// «Diciembre 2026».
export const monthTitle = (month: Month) => capitalized(formatMonth(month));

// «Diciembre».
export const monthName = (month: Month) => monthTitle(month).split(' ')[0] as string;

export function costRow(reading: ReadingRow): CostRow {
  const at = new Date(reading.startedAt);
  const date = localDate(at);
  const when = `${date.slice(8, 10)}/${date.slice(5, 7)} ${localTime(at)}`;
  const seconds = Math.round(reading.durationMs / 1000);
  const { purchase } = reading;
  return {
    id: reading.id,
    title:
      purchase === null
        ? texts.endings[reading.ending]
        : `${purchase.storeName} · ${formatMoney(purchase.totalCents)}`,
    purchaseId: purchase === null ? null : reading.purchaseId,
    detail: [
      when,
      texts.readers[reading.reader],
      texts.images(reading.imageCount),
      `${seconds} s`,
    ].join(' · '),
    cost: formatReadingCost(reading.costMicroUsd),
  };
}

// El gasto del mes, de lo que trajo el servidor: «US$ 0,15».
export const monthTotal = (costs: ReadingCostsResponse) =>
  formatDollars(costs.readings.reduce((sum, reading) => sum + reading.costMicroUsd, 0));

// El primer mes al que se puede ir: el más viejo con lecturas, o este si no hay ninguna.
export const firstMonth = (costs: ReadingCostsResponse, current: Month): Month =>
  costs.months[0]?.month ?? current;
