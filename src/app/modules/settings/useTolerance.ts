// La tolerancia en Configuración (08 · R2.1; maqueta 3, `tolerance`): el monto, que se toca para
// cambiarlo en una hoja con el campo en pesos enteros. Fuera de $ 0 a $ 100.000 no se guarda y dice
// el rango (E04). Cambiada, el aviso «Tolerancia: $ 200» con «Deshacer» (00 · R3.5); si otro celular
// la cambió antes, se ve como quedó.
import { maxTolerancePesos } from '@super-tickets/shared/contracts/settings';
import { formatPesos } from '@super-tickets/shared/format';
import { parseMoney } from '@super-tickets/shared/money';
import { useState } from 'preact/hooks';
import { notices } from '../../platform/notices.ts';
import { settingsApi } from './api.ts';
import { texts } from './texts.ts';

type Tolerance = { balanceToleranceCents: number; version: number };

export type ToleranceSheetModel = {
  value: string;
  error: string | null;
  setValue(value: string): void;
  done(): void;
  close(): void;
};

export type ToleranceModel = {
  // «$ 100».
  amount: string;
  edit(): void;
  sheet: ToleranceSheetModel | null;
};

// Pesos enteros, de 0 a 100.000, en centavos; o nada si no es eso.
export function toleranceCents(text: string): number | undefined {
  const cents = parseMoney(text);
  const fits = cents !== undefined && cents % 100 === 0 && cents >= 0;
  return fits && cents <= maxTolerancePesos * 100 ? cents : undefined;
}

// Manda el valor y trae de nuevo Configuración; cambiado, «Deshacer» manda el cambio inverso.
function sender(reload: () => Promise<void>) {
  async function send(body: Tolerance) {
    const result = await settingsApi.tolerance(body);
    await reload();
    if (!result.ok)
      return notices.notify(
        result.error === 'stale' ? texts.changedElsewhere : texts.toleranceFailed,
      );
    notices.notify(texts.toleranceChanged(formatPesos(body.balanceToleranceCents)), {
      label: texts.undo,
      run: () => void send(result.data.undo),
    });
  }
  return send;
}

export function useTolerance(
  shown: Tolerance | undefined,
  reload: () => Promise<void>,
): ToleranceModel {
  const [open, setOpen] = useState<{ value: string; error: string | null } | null>(null);
  const current = shown?.balanceToleranceCents ?? 0;
  const sheet: ToleranceSheetModel | null = open && {
    ...open,
    setValue: (value) => setOpen({ value, error: null }),
    done() {
      const cents = toleranceCents(open.value);
      if (cents === undefined) return setOpen({ ...open, error: texts.toleranceRange });
      setOpen(null);
      const version = (shown as Tolerance).version;
      if (cents !== current) void sender(reload)({ balanceToleranceCents: cents, version });
    },
    close: () => setOpen(null),
  };
  return {
    amount: formatPesos(current),
    edit: () => setOpen({ value: String(current / 100), error: null }),
    sheet,
  };
}
