// El modelo del detalle de una compra (04 · pantalla 2; diseño de purchases, «2 · El detalle»): se
// trae al abrirse y al volver la conexión. Tocar un dato, un ítem o un descuento abre la hoja para
// corregirlo, la misma de la revisión, y tocar el comercio, la lista para elegir otro; al tocar
// «Listo» se guarda, la compra se ve como quedó con las marcas de nuevo (R4.2) y aparece «Deshacer»
// (00 · R3.5). «Borrar compra» pide confirmación (R5.1). Sin conexión se mira pero no se corrige ni
// se borra (R4.5). Tocar el nombre del producto de un ítem lleva a su producto (R3.3).
import { useStore } from '@carlos-illobre/app-kit/store';
import type { PurchaseChange, PurchaseDetail } from '@super-tickets/shared/contracts/purchases';
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import { localDate } from '@super-tickets/shared/time';
import { useEffect, useRef, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { lastSeen } from '../../platform/last-seen.ts';
import { notices } from '../../platform/notices.ts';
import { paths, purchaseIdOf, router } from '../../platform/router.ts';
import {
  type Form,
  type FormKind,
  openForm,
  reviewTexts,
  type SheetModel,
  type StorePickerModel,
  sheetModel,
  useStorePicker,
} from '../receipt-upload/review/index.ts';
import { purchasesApi } from './api.ts';
import { changeOf, draftOf, errorOf } from './edit.ts';
import { type PurchaseView, purchaseView } from './rules.ts';
import { texts } from './texts.ts';
import { type ReceiptModel, useReceipt } from './useReceipt.ts';

export type PurchaseModel = {
  state: 'loading' | 'failed' | 'missing' | 'ready';
  view: PurchaseView | undefined;
  retry(): void;
  receipt: ReceiptModel;
  // Con conexión se corrige; sin ella, solo se mira (R4.5).
  canEdit: boolean;
  // Un dato, un ítem o un descuento: abre su hoja.
  edit(kind: FormKind): void;
  sheet: SheetModel | null;
  // Tocar el comercio abre la lista para elegir otro (R4.3).
  pickStore(): void;
  stores: StorePickerModel | null;
  remove: RemoveModel;
  // Tocar el nombre del producto de un ítem lleva a su producto (R3.3).
  openProduct(index: number): void;
};

// «Borrar compra» (R5): pide confirmación, porque no se recupera; borrada, vuelve a donde estaba.
export type RemoveModel = {
  asking: boolean;
  ask(): void;
  confirm(): void;
  cancel(): void;
};

// La compra y sus correcciones: cada una se manda con la versión que se ve; si otro celular la
// cambió, se trae como quedó.
function useDetail(id: string, online: boolean) {
  const [detail, setDetail] = useState<PurchaseDetail | undefined>(undefined);
  const [failure, setFailure] = useState<'failed' | 'missing' | undefined>(undefined);
  const version = useRef(0);

  function show(loaded: PurchaseDetail) {
    version.current = loaded.version;
    setDetail(loaded);
  }

  async function load() {
    setFailure(undefined);
    const result = await purchasesApi.detail(id);
    if (result.ok) return show(result.data);
    setFailure(result.error === 'not-found' ? 'missing' : 'failed');
  }

  useEffect(() => {
    if (online) void load();
  }, [online, id]);

  async function send(change: PurchaseChange, notice: string) {
    const result = await purchasesApi.correct(id, { version: version.current, change });
    if (result.ok) {
      show(result.data.purchase);
      const { undo } = result.data;
      return notices.notify(notice, {
        label: reviewTexts.undo,
        run: () => void send(undo, notice),
      });
    }
    if (result.error === 'stale') {
      notices.notify(texts.changedElsewhere);
      return load();
    }
    notices.notify(result.error === 'required' ? texts.amountRequired : reviewTexts.notSaved);
  }

  return { detail, failure, load, send, version: () => version.current };
}

function useRemove(id: string, version: () => number, load: () => Promise<void>): RemoveModel {
  const [asking, setAsking] = useState(false);
  async function confirm() {
    setAsking(false);
    const result = await purchasesApi.remove(id, version());
    if (result.ok) return history.back();
    if (result.error !== 'stale') return notices.notify(texts.removeFailed);
    notices.notify(texts.changedElsewhere);
    await load();
  }
  return {
    asking,
    ask: () => setAsking(true),
    confirm: () => void confirm(),
    cancel: () => setAsking(false),
  };
}

export function usePurchase(): PurchaseModel {
  const id = purchaseIdOf(useStore(router.route));
  const online = useStore(api.online);
  const { detail: fresh, failure, load, send, version } = useDetail(id, online);
  // Sin conexión, la última vista (00 · R3.2).
  const detail = lastSeen.useLastSeen(`purchase:${id}`, fresh);
  const [form, setForm] = useState<Form | null>(null);
  const receipt = useReceipt(id, detail?.copyCount ?? 0);
  const draft = detail && draftOf(detail);
  const stores = useStorePicker({
    draft,
    change: (next, notice) => void send({ kind: 'store', storeId: next.storeId as string }, notice),
    newStore: null,
  });
  return {
    state: failure ?? (detail ? 'ready' : online ? 'loading' : 'failed'),
    view: detail && purchaseView(detail, localDate(new Date())),
    retry: () => void load(),
    receipt,
    canEdit: online,
    edit: (kind) => setForm(openForm(draft as ReviewDraft, kind)),
    sheet:
      form && draft
        ? sheetModel(
            form,
            draft,
            setForm,
            (next, notice) => void send(changeOf(form, draft, next), notice),
            errorOf,
          )
        : null,
    pickStore: stores.open,
    stores: stores.picker,
    remove: useRemove(id, version, load),
    openProduct: (index) =>
      router.navigate(paths.product((detail as PurchaseDetail).items[index]?.productId as string)),
  };
}
