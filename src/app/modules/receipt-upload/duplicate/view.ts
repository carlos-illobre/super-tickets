// Lo que muestra la pantalla Repetido (03 · pantalla 4, R5.3; maqueta 3), sin tecnología: la compra
// guardada y el ticket nuevo lado a lado, con lo que difiere marcado y lo que todavía no se leyó. El
// comercio lleva su marca chica (05 · R1.6): la de la compra guardada y, en el ticket nuevo, la misma
// si dice el mismo comercio (todavía no es una compra: no tiene la suya).
import type { Chain } from '@super-tickets/shared/contracts/purchases';
import type { DuplicateResponse } from '@super-tickets/shared/contracts/receipt-upload';
import { formatDate, formatListDate, formatMoney, formatTime } from '@super-tickets/shared/format';
import { duplicateTexts as texts } from './texts.ts';

type Side = DuplicateResponse['next'];

export type DuplicateRow = {
  label: string;
  previous: string;
  next: string;
  // Lo nuevo dice otra cosa, o todavía no se leyó.
  differs: boolean;
  unread: boolean;
};

export type DuplicateView = {
  // «Diarco Barrio · 06/12 · $ 77.082,15», o que la guardada ya no está.
  summary: string;
  rows: DuplicateRow[];
  // Las marcas del comercio (la primera fila), de cada lado.
  marks: { previous: Chain | null; next: Chain | null };
  // «Ver la anterior · 5 productos», si está.
  seePrevious: string | null;
  byQr: boolean;
};

const dateText = (date: string, time: string | null, withTime: boolean) =>
  withTime
    ? `${formatDate(date)} · ${time === null ? texts.none : formatTime(time)}`
    : formatDate(date);

// Cada dato de un lado, con lo que se compara; nulo, lo que todavía no se leyó (el nuevo sin leer
// no dice la sucursal ni la hora, así que la fecha se compara sin la hora).
type Value = { label: string; text: string | null; key: string | null };

// Sin `key`, se compara lo que se muestra.
const value = (label: string, text: string | null, key?: string | null): Value => ({
  label,
  text,
  key: key === undefined ? text : key,
});

function values(side: Side, read: boolean): Value[] {
  return [
    value(texts.store, side.store),
    value(texts.branch, read ? (side.branch ?? texts.withoutBranch) : null),
    value(
      texts.date,
      side.date === null ? null : dateText(side.date, side.time, read),
      read ? undefined : side.date,
    ),
    value(texts.receiptNumber, side.receiptNumber ?? texts.withoutNumber),
    value(texts.total, side.totalCents === null ? null : formatMoney(side.totalCents)),
  ];
}

export function duplicateView(response: DuplicateResponse, today: string): DuplicateView {
  const { previous, next, read } = response;
  // Lo guardado se muestra entero y se compara como se puede comparar el nuevo.
  const shown = previous === null ? [] : values(previous, true);
  const compared = previous === null ? [] : values(previous, read);
  const rows = values(next, read).map(({ label, text, key }, index) => ({
    label,
    previous: shown[index]?.text ?? texts.none,
    next: text ?? texts.unread,
    differs: key !== null && key !== compared[index]?.key,
    unread: text === null,
  }));
  return {
    summary:
      previous === null
        ? texts.previousGone
        : [
            previous.store,
            formatListDate(previous.date, today),
            formatMoney(previous.totalCents),
          ].join(' · '),
    rows,
    marks: {
      previous: previous?.chain ?? null,
      next: previous !== null && next.store === previous.store ? previous.chain : null,
    },
    seePrevious: previous === null ? null : texts.seePrevious(previous.productCount),
    byQr: !read,
  };
}
