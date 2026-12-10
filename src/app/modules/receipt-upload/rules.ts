// Cómo se ve cada ticket en curso (03 · pantalla 2), sin tecnología: lo que tiene el servidor junto
// con lo que todavía se está mandando desde este celular, el más nuevo arriba (R2.2).
import type { PendingReceipt } from '@super-tickets/shared/contracts/receipt-upload';
import { formatMoney } from '@super-tickets/shared/format';
import { localDate, localTime } from '@super-tickets/shared/time';
import { texts } from './texts.ts';

export type CardAction = 'retry' | 'another' | 'manual' | 'discard';
export type StepState = 'done' | 'now' | 'next';

export type Card = {
  // `local-…` si todavía no llegó entero al servidor desde este celular; si no, su id.
  key: string;
  look: 'reading' | 'review' | 'duplicate' | 'failed';
  title: string;
  // El comercio y el total de uno para revisar.
  detail: string | null;
  meta: string;
  steps: readonly { name: string; state: StepState }[] | null;
  actions: readonly CardAction[];
};

// Lo que se está mandando desde acá, con sus fotos en memoria.
export type LocalTicket = {
  key: string;
  id: string | null;
  partCount: number;
  status: 'sending' | 'failed';
  at: Date;
  // El ticket que no se pudo leer y cuyas fotos reemplaza («Sacar otra», R2.7).
  replaces: string | null;
};

const minute = 60_000;
const day = 24 * 60 * minute;

// «recién», «hoy 20:41», «ayer 09:15» o «04/12 18:30».
export function whenText(at: Date, now: Date): string {
  if (now.getTime() - at.getTime() < minute) return texts.justNow;
  const time = localTime(at);
  const date = localDate(at);
  if (date === localDate(now)) return texts.today(time);
  if (date === localDate(new Date(now.getTime() - day))) return texts.yesterday(time);
  return `${date.slice(8, 10)}/${date.slice(5, 7)} ${time}`;
}

// Los tres pasos (R2.9): los terminados tildados y el siguiente, en curso.
function stepsOf(done: number) {
  return texts.steps.map((name, index) => ({
    name,
    state: (index < done ? 'done' : index === done ? 'now' : 'next') as StepState,
  }));
}

const reading = (key: string, meta: string, done: number): Card => ({
  key,
  look: 'reading',
  title: texts.reading,
  detail: null,
  meta,
  steps: stepsOf(done),
  actions: [],
});

const failed = (key: string, meta: string, title: string, actions: CardAction[]): Card => ({
  key,
  look: 'failed',
  title,
  detail: null,
  meta,
  steps: null,
  actions,
});

function localCard(ticket: LocalTicket, now: Date): Card {
  const meta = texts.uploaded(whenText(ticket.at, now), ticket.partCount);
  return ticket.status === 'sending'
    ? reading(ticket.key, meta, 0)
    : failed(ticket.key, meta, texts.sendFailed, ['retry', 'discard']);
}

// Si fallaron las fotos (02 · R5.1), se saca otra, solo si vinieron de la cámara, se completa a mano
// si se leyó algo, o se descarta; si la lectura no terminó (R5.2), se reintenta. Un PDF demasiado
// largo solo se descarta (03 · R3.7).
function failedActions(receipt: PendingReceipt): CardAction[] {
  if (!['not-a-receipt', 'blurry', 'cut', 'too-long', 'too-large'].includes(receipt.failure ?? ''))
    return ['retry', 'discard'];
  const actions: CardAction[] = receipt.source === 'camera' ? ['another'] : [];
  if (receipt.canComplete) actions.push('manual');
  return [...actions, 'discard'];
}

// Por qué no se pudo leer; un mail que no trae un ticket lo dice así (03 · R3.6).
function failureOf({ failure, source }: PendingReceipt) {
  const code = failure ?? 'invalid';
  return code === 'not-a-receipt' && source === 'mail' ? 'mail-not-a-receipt' : code;
}

function serverCard(receipt: PendingReceipt, now: Date): Card {
  const when = whenText(new Date(receipt.createdAt), now);
  const meta =
    receipt.source === 'mail' ? texts.byMail(when) : texts.uploaded(when, receipt.partCount);
  if (receipt.state === 'reading') return reading(receipt.id, meta, receipt.stepsDone.length);
  // Uno que se mandaba desde un celular que ya no tiene sus fotos (R1.8).
  if (receipt.state === 'sending' || receipt.state === 'send-failed')
    return failed(receipt.id, meta, texts.closedWhileSending, ['discard']);
  if (receipt.state === 'failed')
    return failed(receipt.id, meta, texts.readFailed[failureOf(receipt)], failedActions(receipt));
  if (receipt.state === 'duplicate')
    return {
      key: receipt.id,
      look: 'duplicate',
      title: texts.duplicate(receipt.duplicate, localDate(now)),
      detail: null,
      meta,
      steps: null,
      actions: [],
    };
  const parts = [
    receipt.store,
    receipt.totalCents === null ? null : formatMoney(receipt.totalCents),
  ];
  const detail = parts.filter((part) => part !== null).join(' · ') || texts.noStoreNorTotal;
  return {
    key: receipt.id,
    look: 'review',
    title: texts.toReview(receipt.reason),
    detail,
    meta,
    steps: null,
    actions: [],
  };
}

export function cardsOf(
  pending: readonly PendingReceipt[],
  local: readonly LocalTicket[],
  now: Date,
): Card[] {
  // Uno que se manda desde acá, o cuyas fotos se están reemplazando, se ve como lo de acá.
  const here = new Set(local.flatMap((ticket) => [ticket.id, ticket.replaces]));
  const fromServer = pending.filter((receipt) => !here.has(receipt.id));
  const all = [
    ...local.map((ticket) => ({ at: ticket.at.getTime(), card: localCard(ticket, now) })),
    ...fromServer.map((r) => ({ at: Date.parse(r.createdAt), card: serverCard(r, now) })),
  ];
  return all.sort((a, b) => b.at - a.at).map(({ card }) => card);
}
