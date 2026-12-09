// El modelo de los tickets en curso (03 · pantalla 2): las tarjetas de Inicio y sus opciones, al día
// con el canal en tiempo real mientras alguno se manda o se lee (R2.9; ADR-017).
// «Descartar» pide confirmación (R2.8; 00 · R3.6); sin conexión, las opciones están apagadas.
import { useStore } from '@carlos-illobre/app-kit/store';
import { receiptUploadTopic } from '@supermercado/shared/contracts/receipt-upload';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { realtime } from '../../platform/realtime.ts';
import { paths, router } from '../../platform/router.ts';
import { uploadApi } from './api.ts';
import { drop, outbox, replaceNext, retrySending } from './outbox.ts';
import { applyChange, awaiting, pending, refreshPending } from './pending.ts';
import { type Card, cardsOf } from './rules.ts';

export type PendingModel = {
  cards: readonly Card[];
  canAct: boolean;
  retry(key: string): void;
  // «Sacar otra»: la cámara, para reemplazar las fotos de uno que no se pudo leer.
  takeAnother(key: string): void;
  askDiscard(key: string): void;
  // Si se está pidiendo la confirmación de «Descartar».
  confirming: boolean;
  confirmDiscard(): void;
  cancelDiscard(): void;
};

async function discard(key: string) {
  const here = outbox.get().find((item) => item.key === key);
  const id = here ? (here.id ?? here.replaces) : key;
  if (here) drop(key);
  if (id !== null) await uploadApi.discard(id);
  await refreshPending();
}

// «Reintentar» una lectura que no terminó (02 · R5.2): el servidor la vuelve a leer.
async function retryReading(id: string) {
  await uploadApi.retry(id);
  await refreshPending();
}

export function usePendingReceipts(): PendingModel {
  const receipts = useStore(pending);
  const sending = useStore(outbox);
  const online = useStore(api.online);
  const [asking, setAsking] = useState<string | null>(null);
  // Mientras algo se manda o se lee, el canal en tiempo real trae cada cambio (ADR-017).
  const waiting = awaiting(receipts, sending.length);
  useEffect(
    () => (waiting ? realtime.want(receiptUploadTopic, applyChange) : undefined),
    [waiting],
  );
  const local = sending.map(({ key, id, photos, status, at, replaces }) => ({
    key,
    id,
    partCount: photos.length,
    status,
    at,
    replaces,
  }));
  return {
    cards: cardsOf(receipts, local, new Date()),
    canAct: online,
    retry: (key) =>
      outbox.get().some((item) => item.key === key) ? retrySending(key) : void retryReading(key),
    takeAnother(key) {
      replaceNext(key);
      router.navigate(paths.camera);
    },
    askDiscard: setAsking,
    confirming: asking !== null,
    // Solo se puede confirmar con la pregunta a la vista.
    confirmDiscard: () => {
      void discard(asking as string);
      setAsking(null);
    },
    cancelDiscard: () => setAsking(null),
  };
}
