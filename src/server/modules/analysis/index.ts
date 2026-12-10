// La fachada del análisis (diseño de analysis): sin tablas; lee las compras por la fachada de
// `purchases` y hace las cuentas de `src/shared/analysis` con lo que están hoy (07 · R2.9). Inicio
// pide el gasto del mes (00 · R2.2); Gastos y de dónde sale la inflación, sus rutas (con los nombres
// de `products`).
import { soFar } from '@super-tickets/shared/analysis';
import { type LocalDate, monthOf, sameDayLastMonth } from '@super-tickets/shared/time';
import type { ServerModule } from '../../platform/modules.ts';
import type { Products } from '../products/index.ts';
import type { Purchases } from '../purchases/index.ts';
import { addRoutes } from './routes.ts';

export type MonthlySpending = {
  spentCents: number;
  lastMonthSoFarCents: number;
  changePercent: number | null;
  // El mes en curso es el de la primera compra: no hay con qué comparar.
  isFirstMonth: boolean;
};

export type Analysis = {
  // Lo que va del mes y lo del mes pasado a esta altura (07 · R1.3); sin compras, nada.
  monthlySpending(today: LocalDate): Promise<MonthlySpending | null>;
};

export type AnalysisDeps = { purchases: Purchases; products: Products };

export function analysisModule(deps: AnalysisDeps) {
  const { purchases } = deps;
  const analysis: Analysis = {
    async monthlySpending(today) {
      const first = await purchases.firstMonth();
      if (first === null) return null;
      const from = `${monthOf(sameDayLastMonth(today))}-01`;
      const totals = await purchases.totals(from, today);
      return { ...soFar(totals, today), isFirstMonth: first === monthOf(today) };
    },
  };
  const module: ServerModule = {
    name: 'analysis',
    register: (platform) => addRoutes(platform, deps),
  };
  return { module, analysis };
}
