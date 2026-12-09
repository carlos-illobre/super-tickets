// «Ver ticket» (04 · R3.2; 03 · R6.2): las copias chicas a pantalla completa, con zoom.
import { loadAll, useViewer, type ViewerModel } from '../../platform/viewer.ts';
import { purchasesApi } from './api.ts';
import { texts } from './texts.ts';

export type ReceiptModel = ViewerModel;

export const useReceipt = (id: string, count: number): ReceiptModel =>
  useViewer({
    load: () => loadAll(count, (position) => purchasesApi.copy(id, position)),
    caption: (number, total) => (total > 1 ? texts.copy(number, total) : null),
  });
