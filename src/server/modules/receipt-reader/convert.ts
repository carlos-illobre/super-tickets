// La transcripción a compra leída (ADR-009): convierte cada texto con las cuentas de src/shared y
// marca `unread` lo que el lector dejó vacío o no se puede convertir (02 · R1.3). No calcula nada
// que no esté impreso. Quedan sin marca lo que un ticket puede no traer: el código del renglón
// (02 · R4.5), la sucursal, el subtotal, la cantidad de unidades y el nombre limpio.
import { classifyCode } from '@supermercado/shared/barcode';
import type {
  Flag,
  ReadLine,
  ReadPurchase,
  Transcript,
} from '@supermercado/shared/contracts/receipt-reader';
import { parseMoney } from '@supermercado/shared/money';
import { parseQuantity, thousandths } from '@supermercado/shared/quantity';
import { parseTaxId } from '@supermercado/shared/tax-id';

type Mark = (field: string) => void;
type Discount = Transcript['footerDiscounts'][number];
type Line = Transcript['lines'][number];

const datePattern = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/;
const timePattern = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;

const two = (value: number) => String(value).padStart(2, '0');

// «06/12/2026» o «06/12/26» → «2026-12-06»; un día que no existe, nada.
export function parseReceiptDate(text: string): string | undefined {
  const found = datePattern.exec(text.trim());
  if (!found) return undefined;
  const [, day = '', month = '', year = ''] = found;
  const fullYear = year.length === 2 ? 2000 + Number(year) : Number(year);
  const date = new Date(Date.UTC(fullYear, Number(month) - 1, Number(day)));
  if (date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day))
    return undefined;
  return `${fullYear}-${two(Number(month))}-${two(Number(day))}`;
}

// «18:54:54» o «18:54» → «18:54».
export function parseReceiptTime(text: string): string | undefined {
  const found = timePattern.exec(text.trim());
  if (!found) return undefined;
  const [, hours = '', minutes = ''] = found;
  if (Number(hours) > 23 || Number(minutes) > 59) return undefined;
  return `${two(Number(hours))}:${minutes}`;
}

// Una cantidad con signo: una anulación puede venir en negativo.
function parseSignedQuantity(text: string): number | undefined {
  const trimmed = text.trim();
  const negative = /^[-−]/.test(trimmed);
  const value = parseQuantity(negative ? trimmed.slice(1) : trimmed);
  return value === undefined || !negative ? value : -value;
}

function converter(flags: Flag[]) {
  const mark: Mark = (field) => flags.push({ field, reason: 'unread' });
  // Un dato que tiene que estar: vacío o inconvertible, queda nulo y marcado.
  const required = <T>(
    value: string | null,
    parse: (text: string) => T | undefined,
    field: string,
  ): T | null => {
    const parsed = value === null ? undefined : parse(value);
    if (parsed === undefined) mark(field);
    return parsed ?? null;
  };
  // Un dato que el ticket puede no traer: solo se marca si vino y no se entiende.
  const optional = <T>(
    value: string | null,
    parse: (text: string) => T | undefined,
    field: string,
  ): T | null => (value === null ? null : required(value, parse, field));
  return { required, optional };
}

type Converter = ReturnType<typeof converter>;
const asText = (text: string) => (text.trim() === '' ? undefined : text.trim());
// Un texto que el ticket puede no traer: vacío queda nulo, sin marca.
const optionalText = (value: string | null) => (value === null ? null : (asText(value) ?? null));

function discounts(list: readonly Discount[], at: string, c: Converter) {
  return list.map((discount, index) => ({
    name: c.required(discount.name, asText, `${at}.${index}.name`),
    // Un descuento es siempre una resta: el signo con que se imprime no importa.
    amountCents: c.required(
      discount.amount,
      (text) => {
        const value = parseMoney(text);
        return value === undefined ? undefined : Math.abs(value);
      },
      `${at}.${index}.amountCents`,
    ),
  }));
}

function line(read: Line, index: number, c: Converter): ReadLine {
  const at = `lines.${index}`;
  const code = optionalText(read.code);
  const classified = code === null ? null : classifyCode(code);
  const quantityMilli = c.required(read.quantity, parseSignedQuantity, `${at}.quantityMilli`);
  const fractional = quantityMilli !== null && quantityMilli % thousandths !== 0;
  return {
    description: c.required(read.description, asText, `${at}.description`),
    code: classified?.code ?? null,
    codeKind: classified?.kind ?? null,
    quantityMilli,
    unit: read.byWeight || fractional ? 'kg' : 'unit',
    unitPriceCents: c.required(read.unitPrice, parseMoney, `${at}.unitPriceCents`),
    amountCents: c.required(read.amount, parseMoney, `${at}.amountCents`),
    discounts: discounts(read.discounts, `${at}.discounts`, c),
    cleanName: optionalText(read.cleanName),
  };
}

export function toReadPurchase(read: Transcript): ReadPurchase {
  const flags: Flag[] = [];
  const c = converter(flags);
  const store = {
    tradeName: c.required(read.store.tradeName, asText, 'store.tradeName'),
    // Un CUIT que no cumple el dígito verificador se toma como no leído (02 · R3.6).
    taxId: c.required(read.store.taxId, parseTaxId, 'store.taxId'),
  };
  const result: Omit<ReadPurchase, 'flags'> = {
    store,
    branch: {
      number: optionalText(read.branch.number),
      address: optionalText(read.branch.address),
    },
    date: c.required(read.date, parseReceiptDate, 'date'),
    time: c.required(read.time, parseReceiptTime, 'time'),
    receiptNumber: c.required(read.receiptNumber, asText, 'receiptNumber'),
    lines: read.lines.map((each, index) => line(each, index, c)),
    footerDiscounts: discounts(read.footerDiscounts, 'footerDiscounts', c),
    subtotalCents: c.optional(read.subtotal, parseMoney, 'subtotalCents'),
    totalCents: c.required(read.total, parseMoney, 'totalCents'),
    unitCount: c.optional(read.unitCount, parseUnitCount, 'unitCount'),
  };
  return { ...result, flags };
}

function parseUnitCount(text: string): number | undefined {
  const value = parseQuantity(text);
  return value === undefined || value % thousandths !== 0 ? undefined : value / thousandths;
}
