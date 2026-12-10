// La hoja abierta para corregir (03 · R4.3; maqueta 3), sin tecnología: el título, la nota del QR si
// la hay, los campos con lo escrito, los descuentos de un renglón, el error y «Quitar»; y lo que hace
// cada tecla. La usan la revisión y el detalle de una compra (04 · R4.1).
import type { Flag } from '@super-tickets/shared/contracts/receipt-reader';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import type { FieldName } from './edit.ts';
import { flagsAt } from './facts.ts';
import { applyForm, type DiscountInput, type Form, lineOf, removeOf } from './form.ts';
import { reviewTexts as texts } from './texts.ts';

export type SheetInput = {
  name: string;
  label: string;
  value: string;
  // Teclado de números; con «$» adelante si es un importe.
  numeric: boolean;
  money: boolean;
  // Va al lado del siguiente (la cantidad y el precio).
  half: boolean;
};

export type SheetView = {
  title: string;
  note: string | null;
  inputs: SheetInput[];
  // Solo en un renglón.
  discounts: DiscountInput[] | null;
  error: string | null;
  // «Quitar renglón» o «Quitar descuento», si es uno que ya estaba.
  removeLabel: string | null;
};

const input = (
  name: string,
  label: string,
  values: Record<string, string>,
  kind: 'text' | 'number' | 'money' = 'text',
  half = false,
): SheetInput => ({
  name,
  label,
  value: values[name] as string,
  numeric: kind !== 'text',
  money: kind === 'money',
  half,
});

const fieldTitles: Record<FieldName, string> = {
  branch: texts.branchTitle,
  date: texts.date,
  time: texts.time,
  receiptNumber: texts.numberTitle,
  totalCents: texts.total,
};

function fieldInputs(field: FieldName, values: Record<string, string>): SheetInput[] {
  if (field === 'branch')
    return [
      input('number', texts.branchNumber, values),
      input('address', texts.branchAddress, values),
    ];
  if (field === 'date') return [input('value', texts.dateLabel, values, 'number')];
  if (field === 'time') return [input('value', texts.timeLabel, values, 'number')];
  if (field === 'totalCents') return [input('value', texts.totalLabel, values, 'money')];
  return [input('value', texts.numberLabel, values)];
}

// El QR corrigió la fecha o el total: se dice en la hoja (R4.2).
function qrNote(field: FieldName, flags: readonly Flag[]) {
  const byQr = flagsAt(flags, field).some((flag) => flag.reason === 'per-qr');
  if (!byQr) return null;
  return field === 'date' ? texts.qrDateNote : texts.qrTotalNote;
}

export function sheetView(form: Form, flags: readonly Flag[], unit: 'unit' | 'kg'): SheetView {
  const base = { note: null, discounts: null, error: form.error };
  if (form.kind === 'field')
    return {
      ...base,
      title: fieldTitles[form.field],
      note: qrNote(form.field, flags),
      inputs: fieldInputs(form.field, form.values),
      removeLabel: null,
    };
  if (form.kind === 'newStore')
    return {
      ...base,
      title: texts.newStore,
      inputs: [input('name', texts.storeName, form.values)],
      removeLabel: null,
    };
  if (form.kind === 'discount')
    return {
      ...base,
      title: texts.purchaseDiscount,
      inputs: [
        input('name', texts.name, form.values),
        input('amount', texts.amount, form.values, 'money'),
      ],
      removeLabel: form.index === null ? null : texts.removeDiscount,
    };
  return {
    ...base,
    title: form.index === null ? texts.addLine : texts.fixLine,
    inputs: [
      input('description', texts.description, form.values),
      input('code', texts.code, form.values),
      input('quantity', texts.quantity(unit), form.values, 'number', true),
      input('price', texts.unitPrice, form.values, 'money', true),
      input('amount', texts.amount, form.values, 'money'),
    ],
    discounts: form.discounts,
    removeLabel: form.index === null ? null : texts.removeLine,
  };
}

export type SheetModel = SheetView & {
  setInput(name: string, value: string): void;
  setDiscount(index: number, key: 'name' | 'amount', value: string): void;
  addDiscount(): void;
  removeDiscount(index: number): void;
  done(): void;
  remove(): void;
  close(): void;
};

// La hoja con lo que hace: cada tecla cambia lo escrito; «Listo» aplica el cambio o dice qué
// arreglar, y «Quitar» saca el renglón o el descuento. `change` recibe el borrador nuevo con el texto
// del aviso; `errors`, si está, cambia el texto de un error (el detalle de una compra dice que el
// dato sigue como estaba, 04 · R4.7).
export function sheetModel(
  form: Form,
  draft: ReviewDraft,
  setForm: (form: Form | null) => void,
  change: (next: ReviewDraft, notice: string) => void,
  errors: (error: string) => string = (error) => error,
): SheetModel {
  const unit = form.kind === 'line' ? lineOf(draft, form.index).unit : 'unit';
  const discounts = (list: Form['discounts']) => setForm({ ...form, discounts: list });
  return {
    ...sheetView(form, draft.flags, unit),
    setInput: (name, value) => setForm({ ...form, values: { ...form.values, [name]: value } }),
    setDiscount: (index, key, value) =>
      discounts(form.discounts.map((d, at) => (at === index ? { ...d, [key]: value } : d))),
    addDiscount: () => discounts([...form.discounts, { name: '', amount: '' }]),
    removeDiscount: (index) => discounts(form.discounts.filter((_, at) => at !== index)),
    done() {
      const applied = applyForm(draft, form);
      if ('error' in applied) return setForm({ ...form, error: errors(applied.error) });
      setForm(null);
      change(applied.draft, applied.notice);
    },
    remove() {
      const removed = removeOf(draft, form as Form & { index: number });
      setForm(null);
      change(removed.draft, removed.notice);
    },
    close: () => setForm(null),
  };
}
