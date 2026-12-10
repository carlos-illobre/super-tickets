// Los modelos de de dónde sale la inflación (07 · pantalla 2; diseño de analysis, «2 · De dónde sale la
// inflación»): la de un mes, que pasa al anterior o al siguiente sin dejar el paso en el historial, y
// la acumulada, que abre cada mes con número. Se traen como Gastos (useLoaded). Cada producto de un mes
// abre su evolución del precio (06 · pantalla 2).
import { useStore } from '@carlos-illobre/app-kit/store';
import { nextMonth, previousMonth } from '@super-tickets/shared/time';
import { useLoaded } from '../../platform/loaded.ts';
import { inflationMonthOf, paths, router } from '../../platform/router.ts';
import { analysisApi } from './api.ts';
import {
  type AccumulatedView,
  accumulatedView,
  type InflationSourceView,
  inflationSourceView,
} from './inflation.ts';

type State = 'loading' | 'failed' | 'ready';

export type InflationSourceModel = {
  state: State;
  view: InflationSourceView | undefined;
  previous(): void;
  next(): void;
  retry(): void;
  openProduct(id: string): void;
};

const goToMonth = (month: string) => router.navigate(paths.inflation(month), { replace: true });

export function useInflationSource(): InflationSourceModel {
  const month = inflationMonthOf(useStore(router.route));
  const { shown, missing, retry } = useLoaded(`inflation:${month}`, () =>
    analysisApi.inflation(month),
  );
  return {
    state: shown ? 'ready' : missing,
    view: shown && inflationSourceView(shown),
    previous: () => goToMonth(previousMonth(month)),
    next: () => goToMonth(nextMonth(month)),
    retry,
    openProduct: (id) => router.navigate(paths.product(id)),
  };
}

export type AccumulatedModel = {
  state: State;
  view: AccumulatedView | undefined;
  open(month: string): void;
  retry(): void;
};

export function useAccumulated(): AccumulatedModel {
  const { shown, missing, retry } = useLoaded('accumulated', analysisApi.accumulated);
  return {
    state: shown ? 'ready' : missing,
    view: shown && accumulatedView(shown),
    open: (month) => router.navigate(paths.inflation(month)),
    retry,
  };
}
