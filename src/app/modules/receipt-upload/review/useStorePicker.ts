// Elegir el comercio de un ticket en la revisión (03 · R4.3; 05 · R1.4; maqueta 3): la lista de los
// comercios, que se pide al abrirla, con el elegido tildado; si el ticket no tiene CUIT, también
// «Comercio nuevo, sin CUIT», que pide el nombre. El comercio nuevo se crea al guardar.

import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import type { StoreChoice } from '@super-tickets/shared/contracts/stores';
import { formatTaxId } from '@super-tickets/shared/tax-id';
import { useState } from 'preact/hooks';
import { uploadApi } from '../api.ts';
import { setStore } from './edit.ts';
import { reviewTexts as texts } from './texts.ts';

export type StoreRow = { id: string; name: string; detail: string; chosen: boolean };

export type StorePickerModel = {
  state: 'loading' | 'failed' | 'ready';
  rows: StoreRow[];
  // Solo un ticket sin CUIT puede ir a un comercio nuevo.
  canCreate: boolean;
  choose(id: string): void;
  create(): void;
  retry(): void;
  close(): void;
};

type Picker = {
  draft: ReviewDraft | undefined;
  change(next: ReviewDraft, notice: string): void;
  // La hoja del nombre del comercio nuevo; nada si no se puede crear uno: una compra guardada solo
  // pasa a un comercio que ya existe (04 · R4.3).
  newStore: (() => void) | null;
};

// El elegido: el de la lista o, si no se eligió, el del CUIT leído.
const isChosen = (draft: ReviewDraft, store: StoreChoice) =>
  draft.storeId === store.id ||
  (draft.storeId == null && draft.store.taxId !== null && draft.store.taxId === store.taxId);

export function useStorePicker({ draft, change, newStore }: Picker) {
  const [choices, setChoices] = useState<StoreChoice[] | 'loading' | 'failed' | null>(null);

  async function load() {
    setChoices('loading');
    const result = await uploadApi.storeChoices();
    setChoices(result.ok ? result.data.stores : 'failed');
  }

  const close = () => setChoices(null);
  const current = draft as ReviewDraft;
  const picker: StorePickerModel | null =
    choices === null
      ? null
      : {
          state: typeof choices === 'string' ? choices : 'ready',
          rows: (Array.isArray(choices) ? choices : []).map((store) => ({
            id: store.id,
            name: store.name,
            detail:
              store.taxId === null ? texts.withoutTaxId : texts.withTaxId(formatTaxId(store.taxId)),
            chosen: isChosen(current, store),
          })),
          canCreate: newStore !== null && current.store.taxId === null,
          choose(id) {
            const store = (choices as StoreChoice[]).find((each) => each.id === id) as StoreChoice;
            close();
            change(setStore(current, { ...store }), texts.storeChanged);
          },
          create() {
            close();
            (newStore as () => void)();
          },
          retry: () => void load(),
          close,
        };
  return { open: () => void load(), picker };
}
