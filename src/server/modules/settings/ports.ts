// Lo que settings necesita leer de otros módulos sin importarlos (arquitectura, «Los módulos»):
// modules.ts los conecta con las fachadas de receipt-reader, de purchases y de sign-in.
import type { Reading } from '@super-tickets/shared/contracts/settings';
import type { TrustedDevicesResponse } from '@super-tickets/shared/contracts/sign-in';
import type { RequestSession } from '../../platform/session.ts';

export type ReadingCosts = {
  monthCosts(month: string): Promise<{ totalMicroUsd: number; readings: Reading[] }>;
  monthlyTotals(): Promise<{ month: string; totalMicroUsd: number }[]>;
};

// La cadena y el total de cada compra, para las lecturas que la guardaron (08 · R3.3).
export type PurchaseSummaries = {
  summaries(
    ids: readonly string[],
  ): Promise<Map<string, { storeName: string; totalCents: number }>>;
};

// Los celulares con la huella, para la sesión que pregunta (08 · R4.1).
export type TrustedDevices = {
  list(session: RequestSession): Promise<TrustedDevicesResponse>;
};
