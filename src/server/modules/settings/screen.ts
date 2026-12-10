// Todo lo que pinta Configuración, de un solo pedido (08 · pantalla 1; diseño de settings): la
// tolerancia con su versión (R2.1), lo que costaron las lecturas del mes en curso en la hora de
// Argentina (R3.1), la dirección de los tickets por mail (R5.1), los celulares con la huella de la
// fachada de sign-in (R4.1) y los servicios (R7).
import type { ServicesView } from '@super-tickets/shared/contracts/services';
import type { SettingsResponse } from '@super-tickets/shared/contracts/settings';
import { localDate, monthOf } from '@super-tickets/shared/time';
import type { Platform } from '../../platform/modules.ts';
import { type Db, readSetting } from './data.ts';
import type { ReadingCosts, TrustedDevices } from './ports.ts';

export type ScreenDeps = {
  costs: ReadingCosts;
  devices: TrustedDevices;
  receiptsAddress: () => string | null;
  services: () => ServicesView;
};

export function addScreenRoute({ http, sessions, clock }: Platform, db: Db, deps: ScreenDeps) {
  http.get('/api/settings', sessions.required, async (c) => {
    const month = monthOf(localDate(clock.now()));
    const [tolerance, costs, devices] = await Promise.all([
      readSetting(db, 'balance-tolerance-cents'),
      deps.costs.monthCosts(month),
      deps.devices.list(sessions.of(c)),
    ]);
    return c.json({
      balanceToleranceCents: tolerance.value as number,
      toleranceVersion: tolerance.version,
      receiptsAddress: deps.receiptsAddress(),
      readingCostThisMonthMicroUsd: costs.totalMicroUsd,
      readingCountThisMonth: costs.readings.length,
      devices,
      services: deps.services(),
    } satisfies SettingsResponse);
  });
}
