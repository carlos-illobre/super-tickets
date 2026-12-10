// Las llamadas de Exportar al servidor (diseño de export, «API»): cuántas compras e ítems, validado
// con su contrato, y la planilla, cruda.
import { exportSummary } from '@super-tickets/shared/contracts/export';
import { api } from '../../platform/api.ts';

export const exportApi = {
  summary: () => api.call('/api/export/summary', exportSummary),
  spreadsheet: () => api.file('/api/export/spreadsheet.xlsx'),
};
