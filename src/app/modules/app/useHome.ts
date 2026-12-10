// El modelo de Inicio (diseño de app, «1 · Inicio»): pide /api/home (un solo pedido) al abrirse, al
// volver la conexión y al volver a la vista, nunca solo (00 · R3.7). Si falla después de haberlo
// traído, queda lo último que se vio (00 · R3.2).
import { useStore } from '@carlos-illobre/app-kit/store';
import type { HomeResponse } from '@super-tickets/shared/contracts/app';
import { homeResponse } from '@super-tickets/shared/contracts/app';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { paths, router } from '../../platform/router.ts';
import { signedIn } from '../../shell/session.ts';
import { type SpendingCardView, spendingCard } from '../analysis/index.ts';
import { showPending } from '../receipt-upload/index.ts';

export type HomeModel = {
  state: 'loading' | 'failed' | 'ready';
  // «Cargar ticket» anda solo con conexión (00 · R2.1).
  canUpload: boolean;
  upload(): void;
  // Sin ninguna compra todavía (00 · R2.4).
  firstTime: boolean;
  // La primera vez, si el servidor tiene buzón: «También podés reenviar un ticket por mail», con
  // «Ver cómo», que lleva a la dirección en Configuración (R2.4; 08 · R5.1).
  byMail: boolean;
  seeMail(): void;
  // El gasto del mes, con lo del mes pasado a esta altura (R2.2); sin compras, nada.
  spending: SpendingCardView | null;
  // Tocar el gasto del mes lleva a Gastos (00 · R2.2).
  openSpending(): void;
  retry(): void;
};

const fetchHome = () => api.call('/api/home', homeResponse);

export function useHome(): HomeModel {
  const [home, setHome] = useState<HomeResponse | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const online = useStore(api.online);

  async function load() {
    setFailed(false);
    const result = await fetchHome();
    if (!result.ok) return setFailed(true);
    setHome(result.data);
    showPending(result.data.pending.receipts, result.data.pending.notices);
  }

  useEffect(() => {
    if (online) void load();
  }, [online]);

  useEffect(() => {
    const onShow = () => {
      // Con el candado puesto (lock.ts escucha antes), no se pide nada.
      if (document.visibilityState === 'visible' && signedIn.get()) void load();
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, []);

  return {
    state: home ? 'ready' : failed ? 'failed' : 'loading',
    canUpload: online,
    upload: () => router.navigate(paths.camera),
    firstTime: home ? !home.hasPurchases : false,
    byMail: home ? !home.hasPurchases && home.receiptsAddress !== null : false,
    seeMail: () => router.navigate(paths.settings),
    spending: home?.monthlySpending ? spendingCard(home.monthlySpending, home.today) : null,
    openSpending: () => router.navigate(paths.spending),
    retry: () => void load(),
  };
}
