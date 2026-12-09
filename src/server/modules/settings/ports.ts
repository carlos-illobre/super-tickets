// Lo que settings necesita leer de otros módulos sin importarlos (arquitectura, «Los módulos»):
// modules.ts los conecta con las fachadas de receipt-reader y de purchases.
import type { Reading } from '@supermercado/shared/contracts/settings';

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
