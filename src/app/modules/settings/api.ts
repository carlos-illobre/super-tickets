// Las llamadas de Configuración al servidor (diseño de settings, «API»), validadas con su contrato:
// todo lo de la pantalla de una vez, la tolerancia y lo que cuesta leer tickets.
import {
  readingCostsResponse,
  settingsResponse,
  toleranceResponse,
} from '@super-tickets/shared/contracts/settings';
import { api } from '../../platform/api.ts';

export const settingsApi = {
  settings: () => api.call('/api/settings', settingsResponse),
  // La tolerancia nueva, con la versión que se vio (R2.1).
  tolerance: (body: { balanceToleranceCents: number; version: number }) =>
    api.call('/api/settings/tolerance', toleranceResponse, { method: 'PUT', body }),
  readingCosts: (month: string) =>
    api.call(`/api/settings/reading-costs?month=${month}`, readingCostsResponse),
};
