// Lo que settings necesita leer de otros módulos sin importarlos (arquitectura, «Los módulos»):
// modules.ts los conecta con las fachadas de receipt-reader, de purchases y de sign-in.
import type { AiTestResult, MailTestResult } from '@super-tickets/shared/contracts/services';
import type { Reading } from '@super-tickets/shared/contracts/settings';
import type {
  ConfirmationProof,
  TrustedDevicesResponse,
} from '@super-tickets/shared/contracts/sign-in';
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

// Si la prueba que trae el pedido confirma que es Carlos (08 · R7.5; ADR-018), de un solo uso.
export type Confirmations = {
  verify(session: RequestSession, proof: ConfirmationProof): Promise<boolean>;
};

// Probar los servicios (08 · R7.4): main.ts los conecta con `checkKey` de ai-extract y
// `checkMailbox` de mail-in; las pruebas, con unos de mentira.
export type ServiceChecks = {
  ai(input: { apiKey: string; model: string }): Promise<AiTestResult>;
  mail(account: { host: string; user: string; password: string }): Promise<MailTestResult>;
};
