// Las llamadas de los servicios al servidor (diseño de settings, «API»), validadas con su contrato:
// probar y guardar cada uno.
import {
  aiTestResponse,
  mailTestResponse,
  serviceSaved,
} from '@super-tickets/shared/contracts/services';
import type { ConfirmationProof } from '@super-tickets/shared/contracts/sign-in';
import { api } from '../../../platform/api.ts';

const base = '/api/settings/services';

export type AiData = { apiKey?: string | null; model: string };
export type MailData = {
  host: string;
  user: string;
  password?: string | null;
  receiptsAddress: string;
  ownerAddress: string;
};

export const servicesApi = {
  testAi: (body: { apiKey?: string; model: string }) =>
    api.call(`${base}/ai/test`, aiTestResponse, { method: 'POST', body }),
  testMail: (body: { host: string; user: string; password?: string }) =>
    api.call(`${base}/mail/test`, mailTestResponse, { method: 'POST', body }),
  saveAi: (body: AiData & { proof: ConfirmationProof }) =>
    api.call(`${base}/ai`, serviceSaved, { method: 'PUT', body }),
  saveMail: (body: MailData & { proof: ConfirmationProof }) =>
    api.call(`${base}/mail`, serviceSaved, { method: 'PUT', body }),
};
