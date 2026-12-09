// Cómo se escriben los números y las fechas para leerlos (00 · R4). Recibe lo que guarda el sistema
// (centavos, milésimas, millonésimas de dólar, `YYYY-MM-DD`, `HH:mm`) y devuelve el texto en
// castellano de Argentina. El signo negativo es el «−» tipográfico.

import type { LocalDate, Month } from '../time/index.ts';

const minus = '−';

const grouped = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Un número entero de unidades chicas escrito con `decimals` decimales y coma.
function decimal(units: number, decimals: number): string {
  const scale = 10 ** decimals;
  const whole = Math.trunc(Math.abs(units) / scale);
  const rest = String(Math.abs(units) % scale).padStart(decimals, '0');
  return decimals === 0 ? grouped(whole) : `${grouped(whole)},${rest}`;
}

// «$ 77.082,15»; un importe negativo, «−$ 1.973,81».
export const formatMoney = (cents: number): string =>
  `${cents < 0 ? minus : ''}$ ${decimal(cents, 2)}`;

// Un monto en pesos enteros, como la tolerancia (08 · R2.1; maqueta 3): «$ 100.000».
export const formatPesos = (cents: number): string => `$ ${decimal(Math.trunc(cents / 100), 0)}`;

// Un descuento siempre en negativo, lo guarde el sistema con el signo que lo guarde.
export const formatDiscount = (cents: number): string => formatMoney(-Math.abs(cents));

// «06/12/2026».
export function formatDate(date: LocalDate): string {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

// En las listas, sin el año si es el del día de hoy: «06/12».
export const formatListDate = (date: LocalDate, today: LocalDate): string =>
  date.slice(0, 4) === today.slice(0, 4) ? formatDate(date).slice(0, 5) : formatDate(date);

// De 0 a 23, sin segundos: «18:54».
export const formatTime = (time: string): string => time.slice(0, 5);

const monthNames = [
  ...['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto'],
  ...['septiembre', 'octubre', 'noviembre', 'diciembre'],
];

// «diciembre».
export const formatMonthName = (month: Month): string =>
  monthNames[Number(month.slice(5, 7)) - 1] as string;

// «diciembre 2026».
export const formatMonth = (month: Month): string =>
  `${formatMonthName(month)} ${month.slice(0, 4)}`;

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Como título: «Diciembre 2026»; sin el año, «Diciembre».
export const formatMonthTitle = (month: Month, { year = true } = {}): string =>
  capitalized(year ? formatMonth(month) : formatMonthName(month));

// Las unidades enteras («3 un.»); el peso en kilos con tres decimales («1,095 kg»).
export const formatQuantity = (thousandths: number, unit: 'unit' | 'kg'): string =>
  unit === 'kg' ? `${decimal(thousandths, 3)} kg` : `${decimal(thousandths / 1000, 0)} un.`;

// Con un decimal y su signo: «+8,2 %», «−3,0 %»; lo que redondea a cero va sin signo.
export function formatPercent(percent: number): string {
  const tenths = Math.round(percent * 10);
  const sign = tenths > 0 ? '+' : tenths < 0 ? minus : '';
  return `${sign}${decimal(tenths, 1)} %`;
}

// Sin decimales: «55 %».
export const formatWholePercent = (percent: number): string => `${Math.round(percent)} %`;

// Los dólares se guardan en millonésimas (ADR-004): cada lectura con tres decimales, los totales
// con dos.
export const formatReadingCost = (microdollars: number): string =>
  `US$ ${decimal(Math.round(microdollars / 1000), 3)}`;
export const formatDollars = (microdollars: number): string =>
  `US$ ${decimal(Math.round(microdollars / 10_000), 2)}`;
