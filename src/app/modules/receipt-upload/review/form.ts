// Las hojas para corregir la revisión (03 · R4.3; maqueta 3, decisión 3), sin tecnología: qué campos
// tiene cada una, con lo que ya dice el ticket, y cómo lo que escribió Carlos se vuelve un cambio del
// borrador, o el error que dice cómo escribirlo.
import type { ReadLine } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import { parseMoney } from '@super-tickets/shared/money';
import { parseQuantity, thousandths } from '@super-tickets/shared/quantity';
import { parseReceiptDate, parseReceiptTime } from '@super-tickets/shared/time';
import {
  codeKindOf,
  type FieldName,
  type FieldValue,
  removeFooterDiscount,
  removeLine,
  setField,
  setFooterDiscount,
  setLine,
  setStore,
} from './edit.ts';
import { reviewTexts as texts } from './texts.ts';

export type FormKind =
  | { kind: 'field'; field: FieldName }
  | { kind: 'line'; index: number | null }
  | { kind: 'discount'; index: number | null }
  // Un comercio nuevo, sin CUIT (05 · R1.4).
  | { kind: 'newStore' };

export type DiscountInput = { name: string; amount: string };
export type Form = FormKind & {
  values: Record<string, string>;
  // Los descuentos de un renglón.
  discounts: DiscountInput[];
  error: string | null;
};

// Lo que se escribe, sin puntos de miles: «13158,75».
export function moneyInput(cents: number | null): string {
  if (cents === null) return '';
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.trunc(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

export function quantityInput(milli: number | null): string {
  if (milli === null) return '';
  const rest = milli % thousandths;
  return rest === 0
    ? String(milli / thousandths)
    : (milli / thousandths).toFixed(3).replace('.', ',');
}

const isoToInput = (date: string | null) =>
  date === null ? '' : `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;

function fieldValues(draft: ReviewDraft, field: FieldName): Record<string, string> {
  if (field === 'branch')
    return { number: draft.branch.number ?? '', address: draft.branch.address ?? '' };
  if (field === 'date') return { value: isoToInput(draft.date) };
  if (field === 'totalCents') return { value: moneyInput(draft.totalCents) };
  return { value: draft[field] ?? '' };
}

const emptyLine: ReadLine = {
  description: null,
  code: null,
  codeKind: null,
  quantityMilli: null,
  unit: 'unit',
  unitPriceCents: null,
  amountCents: null,
  discounts: [],
  cleanName: null,
};

export const lineOf = (draft: ReviewDraft, index: number | null) =>
  index === null ? emptyLine : (draft.lines[index] as ReadLine);

export function openForm(draft: ReviewDraft, kind: FormKind): Form {
  const base = { ...kind, discounts: [], error: null };
  if (kind.kind === 'field') return { ...base, values: fieldValues(draft, kind.field) };
  if (kind.kind === 'newStore') return { ...base, values: { name: draft.store.tradeName ?? '' } };
  if (kind.kind === 'discount') {
    const found = kind.index === null ? undefined : draft.footerDiscounts[kind.index];
    return {
      ...base,
      values: { name: found?.name ?? '', amount: moneyInput(found?.amountCents ?? null) },
    };
  }
  const line = lineOf(draft, kind.index);
  return {
    ...base,
    values: {
      description: line.description ?? '',
      code: line.code ?? '',
      quantity: quantityInput(line.quantityMilli),
      price: moneyInput(line.unitPriceCents),
      amount: moneyInput(line.amountCents),
    },
    discounts: line.discounts.map((d) => ({
      name: d.name ?? '',
      amount: moneyInput(d.amountCents),
    })),
  };
}

// Lo que se aplica, con el texto del aviso; o lo que hay que arreglar.
export type Applied = { draft: ReviewDraft; notice: string } | { error: string };

class Wrong extends Error {}

const text = (value: string | undefined) => value?.trim() || null;

// Un importe escrito, o nada si está vacío; un descuento, siempre en positivo.
function moneyOf(value: string | undefined, positive = false): number | null {
  const written = text(value);
  if (written === null) return null;
  const cents = parseMoney(written);
  if (cents === undefined) throw new Wrong(texts.moneyWrong);
  return positive ? Math.abs(cents) : cents;
}

function required(value: string | null, empty: string): string {
  if (value === null) throw new Wrong(empty);
  return value;
}

// Cada dato suelto: vacío es «sin leer», salvo la fecha y el total, que hacen falta para guardar.
const parsers = {
  date: (value: string | null) =>
    parseReceiptDate(required(value, texts.dateEmpty)) ?? fail(texts.dateWrong),
  time: (value: string | null) =>
    value === null ? null : (parseReceiptTime(value) ?? fail(texts.timeWrong)),
  totalCents: (value: string | null) => moneyOf(required(value, texts.totalEmpty)) as number,
  receiptNumber: (value: string | null) => value,
};

function fieldChange(field: FieldName, values: Record<string, string>): FieldValue {
  if (field === 'branch')
    return { field, number: text(values.number), address: text(values.address) };
  return { field, value: parsers[field](text(values.value)) } as FieldValue;
}

function fail(message: string): never {
  throw new Wrong(message);
}

function lineFrom(form: Form, before: ReadLine, isNew: boolean): ReadLine {
  const quantity = text(form.values.quantity);
  const quantityMilli =
    quantity === null ? null : (parseQuantity(quantity) ?? fail(texts.quantityWrong));
  const code = text(form.values.code);
  return {
    ...before,
    description: text(form.values.description),
    code,
    codeKind: codeKindOf(code),
    quantityMilli,
    // Uno nuevo con decimales es por peso.
    unit: isNew && quantityMilli !== null && quantityMilli % thousandths !== 0 ? 'kg' : before.unit,
    unitPriceCents: moneyOf(form.values.price),
    amountCents: moneyOf(form.values.amount),
    discounts: form.discounts
      .filter((d) => text(d.name) !== null || text(d.amount) !== null)
      .map((d) => ({ name: text(d.name), amountCents: moneyOf(d.amount, true) })),
  };
}

function changed(draft: ReviewDraft, form: Form): { draft: ReviewDraft; notice: string } {
  if (form.kind === 'field')
    return {
      draft: setField(draft, fieldChange(form.field, form.values)),
      notice: texts.changed[form.field],
    };
  if (form.kind === 'newStore') {
    const name = required(text(form.values.name), texts.storeNameEmpty);
    return { draft: setStore(draft, { id: null, name, taxId: null }), notice: texts.storeCreated };
  }
  if (form.kind === 'line') {
    const line = lineFrom(form, lineOf(draft, form.index), form.index === null);
    const name = line.cleanName ?? line.description ?? texts.newLine;
    return {
      draft: setLine(draft, form.index, line),
      notice: form.index === null ? texts.added : texts.lineFixed(name),
    };
  }
  const amountCents = moneyOf(form.values.amount, true) ?? fail(texts.discountEmpty);
  return {
    draft: setFooterDiscount(draft, form.index, { name: text(form.values.name), amountCents }),
    notice: form.index === null ? texts.discountAdded : texts.discountFixed,
  };
}

export function applyForm(draft: ReviewDraft, form: Form): Applied {
  try {
    return changed(draft, form);
  } catch (error) {
    // Solo lanza lo escrito que no se entiende.
    return { error: (error as Wrong).message };
  }
}

// «Quitar renglón» o «Quitar descuento».
export function removeOf(draft: ReviewDraft, form: Form & { index: number }) {
  return form.kind === 'line'
    ? { draft: removeLine(draft, form.index), notice: texts.removed }
    : { draft: removeFooterDiscount(draft, form.index), notice: texts.discountRemoved };
}
