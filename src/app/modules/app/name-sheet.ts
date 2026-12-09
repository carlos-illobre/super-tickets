// La hoja para cambiar un nombre (06 · R2.1; 05 · R1.5, R2.4; maqueta 3, `editSheet`): un solo campo con
// el nombre como está, «Listo» y, si quedó vacío, el error en lugar de guardarlo. El mismo nombre no
// manda nada. Tocar afuera la cierra sin cambiar nada. La usan el producto, el comercio y la sucursal.
// Cambiado, el aviso «Nombre cambiado» con «Deshacer» (00 · R3.5).
import type { ApiResult } from '@carlos-illobre/app-kit/api';
import { useState } from 'preact/hooks';
import { notices } from '../../platform/notices.ts';
import { texts } from './texts.ts';

const notifyRenamed = (undo: () => void) =>
  notices.notify(texts.nameChanged, { label: texts.undo, run: undo });

type NameBody = { name: string; version: number };

// Manda el nombre y trae de nuevo lo que se ve; cambiado, «Deshacer» manda el cambio inverso. Si otro
// celular lo cambió, se ve como quedó (`stale`); si no llegó, que no se pudo.
export function sendRename(
  call: (body: NameBody) => Promise<ApiResult<{ undo: NameBody }>>,
  reload: () => void,
  failed: { stale: string; other: string },
) {
  async function send(body: NameBody) {
    const result = await call(body);
    reload();
    if (result.ok) return notifyRenamed(() => void send(result.data.undo));
    notices.notify(result.error === 'stale' ? failed.stale : failed.other);
  }
  return send;
}

export type NameSheetModel = {
  title: string;
  label: string;
  value: string;
  maxLength: number;
  error: string | null;
  setValue(value: string): void;
  done(): void;
  close(): void;
};

type Open = { title: string; label: string; value: string };

export function useNameSheet(maxLength: number, save: (name: string) => void) {
  const [open, setOpen] = useState<(Open & { before: string; error: string | null }) | null>(null);
  const sheet: NameSheetModel | null = open && {
    ...open,
    maxLength,
    setValue: (value) => setOpen({ ...open, value, error: null }),
    done() {
      const name = open.value.trim();
      if (name === '') return setOpen({ ...open, error: texts.emptyName });
      setOpen(null);
      if (name !== open.before) save(name);
    },
    close: () => setOpen(null),
  };
  return {
    sheet,
    open: (what: Open) => setOpen({ ...what, before: what.value, error: null }),
  };
}
