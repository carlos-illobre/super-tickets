// Terminar la revisión (03 · R4.4–R4.7): «Guardar» guarda la compra aunque no cierre y vuelve a donde
// estaba con el aviso de guardado; sin comercio, fecha, total o algún importe no se guarda y se dice
// qué falta, al pie, hasta que se completa; si con lo corregido resulta repetido, pasa a la pantalla
// Repetido. «Descartar» pide confirmación. Sin conexión no se hace ninguna de las dos.
import type { ReviewDraft } from '@super-tickets/shared/contracts/receipt-upload';
import { type MissingField, missingToSave } from '@super-tickets/shared/receipt';
import { useState } from 'preact/hooks';
import { notices } from '../../../platform/notices.ts';
import { paths, router } from '../../../platform/router.ts';
import { uploadApi } from '../api.ts';
import { showNotices } from '../notices.ts';
import { pending, refreshPending } from '../pending.ts';
import { reviewTexts as texts } from './texts.ts';

export type FinishModel = {
  // Lo que falta para guardar, si ya se intentó: «Falta la fecha».
  missing: readonly string[];
  save(): void;
  askDiscard(): void;
  // Si se está pidiendo la confirmación de «Descartar».
  confirming: boolean;
  confirmDiscard(): void;
  cancelDiscard(): void;
};

type Draft = {
  id: string;
  draft: ReviewDraft | undefined;
  // Lo corregido que todavía se está mandando, y su versión.
  settled(): Promise<number>;
  load(): Promise<void>;
};

const leave = (id: string) => {
  pending.set(pending.get().filter((ticket) => ticket.id !== id));
  history.back();
};

async function save({ id, settled, load }: Draft) {
  const result = await uploadApi.save(id, await settled());
  if (result.ok) {
    showNotices([result.data.notice]);
    return leave(id);
  }
  if (result.error === 'stale') {
    notices.notify(texts.changedElsewhere);
    return load();
  }
  // Con lo corregido resultó repetido (R5.7): la pantalla Repetido ocupa el lugar de la revisión.
  if (result.error === 'duplicate') return router.navigate(paths.duplicate(id), { replace: true });
  notices.notify(texts.saveFailed);
}

async function discard(id: string) {
  const result = await uploadApi.discard(id);
  if (!result.ok) return notices.notify(texts.discardFailed);
  leave(id);
  await refreshPending();
}

export function useFinish(state: Draft): FinishModel {
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const missing: MissingField[] = tried && state.draft ? missingToSave(state.draft) : [];
  return {
    missing: missing.map((field) => texts.missingToSave[field]),
    save() {
      setTried(true);
      if (missingToSave(state.draft as ReviewDraft).length === 0) void save(state);
    },
    askDiscard: () => setAsking(true),
    confirming: asking,
    confirmDiscard() {
      setAsking(false);
      void discard(state.id);
    },
    cancelDiscard: () => setAsking(false),
  };
}
