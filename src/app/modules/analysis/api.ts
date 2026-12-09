// Las llamadas del análisis al servidor (diseño de analysis, «API»), validadas con su contrato.
import { spendingResponse } from '@supermercado/shared/contracts/analysis';
import { api } from '../../platform/api.ts';

const base = '/api/analysis';

export const analysisApi = {
  spending: () => api.call(`${base}/spending`, spendingResponse),
};
