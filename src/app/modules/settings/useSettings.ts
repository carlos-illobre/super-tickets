// El modelo de Configuración (08 · pantalla 1): todo llega de un solo pedido, al abrirse y al volver
// la conexión, y se vuelve a traer después de cada cambio. La tolerancia (R2), el gasto del mes en
// lecturas con el acceso a su pantalla (R3), la dirección de los tickets por mail con «Copiar» (R5;
// si el servidor no tiene buzón, no está), los celulares con la huella (R4) y los servicios (R7).
import { useStore } from '@carlos-illobre/app-kit/store';
import type { SettingsResponse } from '@super-tickets/shared/contracts/settings';
import { formatDollars } from '@super-tickets/shared/format';
import { useEffect, useState } from 'preact/hooks';
import { api } from '../../platform/api.ts';
import { notices } from '../../platform/notices.ts';
import { paths, router } from '../../platform/router.ts';
import { settingsApi } from './api.ts';
import { monthName } from './rules.ts';
import { type ServicesModel, useServices } from './services/useServices.ts';
import { texts } from './texts.ts';
import { thisMonth } from './useReadingCosts.ts';
import { type ToleranceModel, useTolerance } from './useTolerance.ts';
import { type TrustedDevicesModel, useTrustedDevices } from './useTrustedDevices.ts';

export type CostsSummaryModel = {
  // «Diciembre».
  month: string;
  // «12 lecturas con la IA» o «Todavía no se leyó ningún ticket».
  summary: string;
  total: string;
  open(): void;
};

export type MailModel = { address: string; copy(): void };

export type SettingsModel = {
  state: 'loading' | 'failed' | 'ready';
  retry(): void;
  // Sin conexión no se cambia nada (00 · R3.2).
  canChange: boolean;
  tolerance: ToleranceModel;
  costs: CostsSummaryModel;
  mail: MailModel | null;
  devices: TrustedDevicesModel;
  services: ServicesModel;
};

// «Copiar» (E08): al portapapeles, para pegarla en el mail.
const copy = (address: string) =>
  navigator.clipboard.writeText(address).then(
    () => notices.notify(texts.copied),
    () => notices.notify(texts.copyFailed),
  );

const mailOf = (address: string | null | undefined): MailModel | null =>
  address ? { address, copy: () => void copy(address) } : null;

const costsOf = (loaded: SettingsResponse | undefined): CostsSummaryModel => {
  const count = loaded?.readingCountThisMonth ?? 0;
  return {
    month: monthName(thisMonth()),
    summary: count === 0 ? texts.noReadings : texts.withAi(count),
    total: formatDollars(loaded?.readingCostThisMonthMicroUsd ?? 0),
    open: () => router.navigate(paths.readingCosts),
  };
};

export function useSettings(): SettingsModel {
  const online = useStore(api.online);
  const [loaded, setLoaded] = useState<SettingsResponse | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  async function load() {
    setFailed(false);
    const result = await settingsApi.settings();
    if (!result.ok) return setFailed(true);
    setLoaded(result.data);
  }
  useEffect(() => {
    if (online) void load();
  }, [online]);
  const tolerance = useTolerance(
    loaded && {
      balanceToleranceCents: loaded.balanceToleranceCents,
      version: loaded.toleranceVersion,
    },
    load,
  );
  return {
    state: loaded ? 'ready' : failed ? 'failed' : 'loading',
    retry: () => void load(),
    canChange: online,
    tolerance,
    costs: costsOf(loaded),
    mail: mailOf(loaded?.receiptsAddress),
    devices: useTrustedDevices(loaded?.devices, load, online),
    services: useServices(loaded?.services, load, online),
  };
}
