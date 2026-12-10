// Las llamadas del análisis al servidor (diseño de analysis, «API»), validadas con su contrato.
import {
  accumulatedSource,
  inflationSource,
  spendingResponse,
} from '@super-tickets/shared/contracts/analysis';
import { api } from '../../platform/api.ts';

const base = '/api/analysis';

export const analysisApi = {
  spending: () => api.call(`${base}/spending`, spendingResponse),
  inflation: (month: string) => api.call(`${base}/inflation/${month}`, inflationSource),
  accumulated: () => api.call(`${base}/inflation`, accumulatedSource),
};
