// La hora de Argentina (arquitectura, «Los datos»): «hoy» y la hora se cuentan en Buenos Aires,
// sea cual sea la zona del servidor o del celular. Las fechas van como `YYYY-MM-DD`, las horas como
// `HH:mm` y los meses como `YYYY-MM`.

export const timeZone = 'America/Argentina/Buenos_Aires';

export type LocalDate = string;
export type Month = string;

// en-CA escribe la fecha como YYYY-MM-DD; h23, la hora de 00 a 23.
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone });
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export const localDate = (at: Date): LocalDate => dateFormat.format(at);
export const localTime = (at: Date): string => timeFormat.format(at);

export const monthOf = (date: LocalDate): Month => date.slice(0, 7);
export const dayOfMonth = (date: LocalDate): number => Number(date.slice(8, 10));

const pad = (value: number) => String(value).padStart(2, '0');
const parts = (month: Month) => month.split('-').map(Number) as [number, number];

export function previousMonth(month: Month): Month {
  const [year, number] = parts(month);
  return number === 1 ? `${year - 1}-12` : `${year}-${pad(number - 1)}`;
}

export function nextMonth(month: Month): Month {
  const [year, number] = parts(month);
  return number === 12 ? `${year + 1}-01` : `${year}-${pad(number + 1)}`;
}

// Los días del mes: el día 0 del mes siguiente es el último de este.
const daysIn = (month: Month) => {
  const [year, number] = parts(month);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
};

// El mismo día del mes anterior; si ese mes no lo tiene, su último día.
export function sameDayLastMonth(date: LocalDate): LocalDate {
  const month = previousMonth(monthOf(date));
  return `${month}-${pad(Math.min(dayOfMonth(date), daysIn(month)))}`;
}

const datePattern = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/;
const timePattern = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;

// Una fecha como la imprime un ticket o la escribe Carlos: «06/12/2026» o «06/12/26» → «2026-12-06»;
// un día que no existe, nada.
export function parseReceiptDate(text: string): LocalDate | undefined {
  const found = datePattern.exec(text.trim());
  if (!found) return undefined;
  const [, day = '', month = '', year = ''] = found;
  const fullYear = year.length === 2 ? 2000 + Number(year) : Number(year);
  const date = new Date(Date.UTC(fullYear, Number(month) - 1, Number(day)));
  if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day))
    return undefined;
  return `${fullYear}-${pad(Number(month))}-${pad(Number(day))}`;
}

// «18:54:54» o «18:54» → «18:54».
export function parseReceiptTime(text: string): string | undefined {
  const found = timePattern.exec(text.trim());
  if (!found) return undefined;
  const [, hours = '', minutes = ''] = found;
  if (Number(hours) > 23 || Number(minutes) > 59) return undefined;
  return `${pad(Number(hours))}:${minutes}`;
}
