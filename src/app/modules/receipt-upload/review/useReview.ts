// El modelo de la revisión de un ticket (03 · pantalla 3; diseño de receipt-upload, «3 · Revisar»):
// trae el ticket al abrirse y al volver la conexión; cada corrección se ve enseguida (R4.3) y se
// guarda en el borrador del servidor al tocar «Listo», con «Deshacer» (00 · R3.5), así al salir y
// volver sigue ahí (R4.5). Sin conexión se mira pero no se corrige (R4.7). «Ver foto» pide las fotos
// recién entonces.
import { useStore } from '@carlos-illobre/app-kit/store';
import type { ReviewDraft, ReviewResponse } from '@supermercado/shared/contracts/receipt-upload';
import { localDate } from '@supermercado/shared/time';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../../../platform/api.ts';
import { notices } from '../../../platform/notices.ts';
import { reviewIdOf, router } from '../../../platform/router.ts';
import { loadAll, useViewer, type ViewerModel } from '../../../platform/viewer.ts';
import { uploadApi } from '../api.ts';
import { applyForm, type Form, type FormKind, lineOf, openForm, removeOf } from './form.ts';
import { type SheetView, sheetView } from './sheet.ts';
import { reviewTexts as texts } from './texts.ts';
import { type FinishModel, useFinish } from './useFinish.ts';
import { type StorePickerModel, useStorePicker } from './useStorePicker.ts';
import { type ReviewView, reviewView } from './view.ts';

export type SheetModel = SheetView & {
  setInput(name: string, value: string): void;
  setDiscount(index: number, key: 'name' | 'amount', value: string): void;
  addDiscount(): void;
  removeDiscount(index: number): void;
  done(): void;
  remove(): void;
  close(): void;
};

export type ReviewModel = {
  state: 'loading' | 'failed' | 'missing' | 'ready';
  view: ReviewView | undefined;
  // Con conexión se corrige; sin ella, solo se mira (R4.7).
  canEdit: boolean;
  // Uno que llegó por mail no tiene foto.
  canSeePhoto: boolean;
  retry(): void;
  edit(kind: FormKind): void;
  sheet: SheetModel | null;
  photo: ViewerModel;
  // Tocar el comercio abre la lista para elegirlo (05 · R1.4).
  pickStore(): void;
  stores: StorePickerModel | null;
  finish: FinishModel;
};

type Loaded = Omit<ReviewResponse, 'draft'>;

function usePhoto(id: string, ticket: Loaded | undefined) {
  return useViewer({
    load: () => loadAll((ticket as Loaded).partCount, (position) => uploadApi.photo(id, position)),
    caption: (number, count) => (count > 1 ? texts.photoCaption(number, count) : null),
  });
}

function sheetModel(
  form: Form,
  draft: ReviewDraft,
  setForm: (form: Form | null) => void,
  change: (next: ReviewDraft, notice: string) => void,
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
      if ('error' in applied) return setForm({ ...form, error: applied.error });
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

// El ticket y lo corregido: cada cambio se ve enseguida y se guarda en fila, en orden; si otro
// celular lo cambió, se trae como quedó; si no se pudo guardar, vuelve a como estaba.
function useDraft(id: string, online: boolean) {
  const [ticket, setTicket] = useState<Loaded | undefined>(undefined);
  const [draft, setDraft] = useState<ReviewDraft | undefined>(undefined);
  const [failure, setFailure] = useState<'failed' | 'missing' | undefined>(undefined);
  const version = useRef(0);
  const saving = useRef<Promise<void>>(Promise.resolve());

  async function load() {
    setFailure(undefined);
    const result = await uploadApi.review(id);
    if (!result.ok)
      return setFailure(
        ['not-found', 'not-to-review'].includes(result.error) ? 'missing' : 'failed',
      );
    const { draft: loaded, ...rest } = result.data;
    version.current = rest.version;
    setTicket(rest);
    setDraft(loaded);
  }

  useEffect(() => {
    if (online) void load();
  }, [online, id]);

  async function persist(next: ReviewDraft, previous: ReviewDraft, notice: string) {
    const result = await uploadApi.saveDraft(id, next, version.current);
    if (result.ok) {
      version.current = result.data.version;
      return notices.notify(notice, { label: texts.undo, run: () => change(previous, notice) });
    }
    if (result.error === 'stale') {
      notices.notify(texts.changedElsewhere);
      return load();
    }
    setDraft(previous);
    notices.notify(texts.notSaved);
  }

  function change(next: ReviewDraft, notice: string) {
    const previous = draft as ReviewDraft;
    setDraft(next);
    saving.current = saving.current.then(() => persist(next, previous, notice));
  }

  // Cuando llegó lo que todavía se está mandando: la versión que se ve.
  const settled = () => saving.current.then(() => version.current);
  return { ticket, draft, failure, load, change, settled };
}

export function useReview(): ReviewModel {
  const id = reviewIdOf(useStore(router.route));
  const online = useStore(api.online);
  const { ticket, draft, failure, load, change, settled } = useDraft(id, online);
  const [form, setForm] = useState<Form | null>(null);
  const photo = usePhoto(id, ticket);
  const stores = useStorePicker({
    draft,
    change,
    newStore: () => setForm(openForm(draft as ReviewDraft, { kind: 'newStore' })),
  });
  return {
    state: failure ?? (draft ? 'ready' : 'loading'),
    view: draft && ticket && reviewView(draft, ticket.toleranceCents, localDate(new Date())),
    canEdit: online,
    canSeePhoto: ticket?.source === 'camera',
    retry: () => void load(),
    edit: (kind) => setForm(openForm(draft as ReviewDraft, kind)),
    sheet: form && draft ? sheetModel(form, draft, setForm, change) : null,
    photo,
    pickStore: stores.open,
    stores: stores.picker,
    finish: useFinish({ id, draft, settled, load }),
  };
}
