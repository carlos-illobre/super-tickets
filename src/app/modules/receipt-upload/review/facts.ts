// Los datos sueltos de la revisión (03 · pantalla 3; maqueta 3), sin tecnología: el comercio, la
// sucursal, la fecha, la hora y el número, cada uno con su marca y su etiqueta («según el QR», «Fecha
// futura», «Marcado»). Tocar uno lo corrige.
import type { Flag } from '@supermercado/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@supermercado/shared/contracts/receipt-upload';
import { formatDate, formatTime } from '@supermercado/shared/format';
import { formatTaxId } from '@supermercado/shared/tax-id';
import type { FieldName } from './edit.ts';
import { reviewTexts as texts } from './texts.ts';

export type Fact = {
  field: FieldName | 'store';
  // Adónde lleva la etiqueta de arriba.
  target: string;
  label: string;
  value: string;
  // Sin leer: se ve en ámbar.
  empty: boolean;
  flagged: boolean;
  tag: string | null;
};

// Las marcas de un dato o de lo que tiene adentro («branch» incluye «branch.number»).
export const flagsAt = (flags: readonly Flag[], field: string) =>
  flags.filter((flag) => flag.field === field || flag.field.startsWith(`${field}.`));

const has = (flags: readonly Flag[], reason: Flag['reason']) =>
  flags.some((flag) => flag.reason === reason);

export const targetOf = (field: string) => `f-${field}`;

// La etiqueta de lo que dice cada marca; si no dice nada propio, «Marcado».
function tagOf(flags: readonly Flag[], date: string | null, today: string): string | null {
  if (flags.length === 0) return null;
  if (has(flags, 'no-tax-id')) return texts.noTaxId;
  if (has(flags, 'per-qr')) return texts.perQr;
  if (has(flags, 'doubtful-date'))
    return (date as string) > today ? texts.futureDateTag : texts.oldDateTag;
  return texts.flagged;
}

function fact(
  field: Fact['field'],
  label: string,
  value: string | null,
  absent: string,
  context: { flags: readonly Flag[]; date: string | null; today: string },
): Fact {
  const flags = flagsAt(context.flags, field);
  return {
    field,
    target: targetOf(field),
    label,
    value: value ?? (flags.length > 0 ? texts.unread : absent),
    empty: value === null && flags.length > 0,
    flagged: flags.length > 0,
    tag: tagOf(flags, context.date, context.today),
  };
}

export const branchText = (branch: ReviewDraft['branch']) =>
  [branch.number, branch.address].filter((part) => part !== null).join(' · ') || null;

export const storeText = (store: ReviewDraft['store']) =>
  store.tradeName ?? (store.taxId === null ? null : formatTaxId(store.taxId));

export function factsOf(draft: ReviewDraft, flags: readonly Flag[], today: string): Fact[] {
  const context = { flags, date: draft.date, today };
  return [
    fact('store', texts.store, storeText(draft.store), texts.unread, context),
    fact('branch', texts.branch, branchText(draft.branch), texts.withoutBranch, context),
    fact(
      'date',
      texts.date,
      draft.date === null ? null : formatDate(draft.date),
      texts.unread,
      context,
    ),
    fact(
      'time',
      texts.time,
      draft.time === null ? null : formatTime(draft.time),
      texts.withoutTime,
      context,
    ),
    fact('receiptNumber', texts.receiptNumber, draft.receiptNumber, texts.withoutNumber, context),
  ];
}
