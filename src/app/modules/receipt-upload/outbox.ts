// Los tickets que salieron de la cámara y se están mandando (03 · R1.4, R1.7, R1.8; R2.1): sus fotos
// viven solo en la memoria del celular, nunca se guardan en él (constitución, V). Primero se reserva
// el ticket y después sale cada parte, de a una; con la aplicación oculta, la parte que ya salió
// termina y no empieza ninguna nueva hasta volver (00 · R3.7). Si algo falla, el ticket queda «No se
// pudo mandar» con sus fotos, para «Reintentar».
import { createStore } from '@carlos-illobre/app-kit/store';
import type { Photo } from '@carlos-illobre/camera';
import type { PendingReceipt } from '@super-tickets/shared/contracts/receipt-upload';
import { uploadApi } from './api.ts';
import { pending, refreshPending } from './pending.ts';

export type Outgoing = {
  // Cómo se lo conoce en el celular; `id`, en el servidor, una vez reservado.
  key: string;
  id: string | null;
  photos: readonly Photo[];
  status: 'sending' | 'failed';
  at: Date;
  // El ticket que no se pudo leer y cuyas fotos reemplaza («Sacar otra», R2.7).
  replaces: string | null;
};

export const outbox = createStore<readonly Outgoing[]>([]);
let last = 0;

const find = (key: string) => outbox.get().find((item) => item.key === key);
const update = (key: string, change: Partial<Outgoing>) =>
  outbox.set(outbox.get().map((item) => (item.key === key ? { ...item, ...change } : item)));
export const drop = (key: string) => outbox.set(outbox.get().filter((item) => item.key !== key));

const reading = (id: string, partCount: number, at: Date): PendingReceipt => ({
  id,
  source: 'camera',
  state: 'reading',
  createdAt: at.toISOString(),
  partCount,
  stepsDone: [],
  failure: null,
  store: null,
  totalCents: null,
  reason: null,
  canComplete: false,
  duplicate: null,
});

// Espera a que la aplicación esté a la vista.
const visible = () =>
  new Promise<void>((resolve) => {
    if (document.visibilityState === 'visible') return resolve();
    const onChange = () => {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onChange);
      resolve();
    };
    document.addEventListener('visibilitychange', onChange);
  });

// El ticket en el servidor: lo reserva, le pide recibir las fotos que reemplazan a las de uno que no
// se pudo leer o, si ya estaba, volver a recibir sus partes.
async function reserved(item: Outgoing): Promise<string | undefined> {
  if (item.id !== null) return (await uploadApi.retry(item.id)).ok ? item.id : undefined;
  // El QR se busca en cada foto; vale el primero que se leyó.
  const qrText = item.photos.find((photo) => photo.qrText !== undefined)?.qrText ?? null;
  const id = item.replaces ?? (await reserveNew(item.photos.length, qrText));
  if (id === undefined) return undefined;
  if (item.replaces !== null && !(await uploadApi.retake(id, item.photos.length, qrText)).ok)
    return undefined;
  update(item.key, { id });
  return id;
}

async function reserveNew(partCount: number, qrText: string | null) {
  const result = await uploadApi.reserve(partCount, qrText);
  return result.ok ? result.data.id : undefined;
}

async function send(key: string) {
  const id = await reserved(find(key) as Outgoing);
  if (id === undefined) return update(key, { status: 'failed' });
  for (const [index, photo] of (find(key) as Outgoing).photos.entries()) {
    await visible();
    const sent = await uploadApi.sendPart(id, index + 1, photo.bytes);
    if (!sent.ok) return update(key, { status: 'failed' });
  }
  // Ya está en el servidor, que lo lee: se ve como los demás tickets en curso, y después como lo
  // cuenta el servidor.
  const { photos, at } = find(key) as Outgoing;
  const others = pending.get().filter((receipt) => receipt.id !== id);
  pending.set([reading(id, photos.length, at), ...others]);
  drop(key);
  await refreshPending();
}

// `replaces`: el ticket que no se pudo leer y cuyas fotos reemplazan estas («Sacar otra»).
export function enqueue(photos: readonly Photo[], replaces: string | null = null): void {
  last += 1;
  const key = `local-${last}`;
  const item: Outgoing = { key, id: null, photos, status: 'sending', at: new Date(), replaces };
  outbox.set([item, ...outbox.get()]);
  void send(key);
}

export function retrySending(key: string): void {
  update(key, { status: 'sending' });
  void send(key);
}

// «Sacar otra» (R2.7): el ticket cuyas fotos va a reemplazar la cámara que se abre. La cámara lo toma
// al abrirse; si se sale sin «Leer ticket», el ticket queda como estaba.
let replacing: string | null = null;

export const replaceNext = (id: string) => {
  replacing = id;
};

export function takeReplacing(): string | null {
  const id = replacing;
  replacing = null;
  return id;
}
