// Las llamadas de Configuración al servidor (diseño de settings, «API»), validadas con su contrato:
// por ahora, lo que cuesta leer tickets.
import { readingCostsResponse } from '@supermercado/shared/contracts/settings';
import { api } from '../../platform/api.ts';

export const settingsApi = {
  readingCosts: (month: string) =>
    api.call(`/api/settings/reading-costs?month=${month}`, readingCostsResponse),
};
