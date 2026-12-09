// Lo que settings necesita leer de otros módulos sin importarlos (arquitectura, «Los módulos»):
// modules.ts lo conecta con la fachada de receipt-reader.
import type { ReadingRow } from '@supermercado/shared/contracts/settings';

export type ReadingCosts = {
  monthCosts(month: string): Promise<{ totalMicroUsd: number; readings: ReadingRow[] }>;
  monthlyTotals(): Promise<{ month: string; totalMicroUsd: number }[]>;
};
