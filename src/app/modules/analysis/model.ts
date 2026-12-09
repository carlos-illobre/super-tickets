// La fachada del módulo analysis para la vista (ADR-005): el gasto del mes, Gastos, de dónde sale la
// inflación y sus textos.
export type {
  AccumulatedMonth,
  AccumulatedView,
  InflationSourceView,
  SourceProduct,
} from './inflation.ts';
export type { SpendingCardView } from './rules.ts';
export type { Bar, InflationRow, MonthRow, SelectedView, SpendingView } from './spending.ts';
export { texts } from './texts.ts';
export {
  type AccumulatedModel,
  type InflationSourceModel,
  useAccumulated,
  useInflationSource,
} from './useInflation.ts';
export { type SpendingModel, useSpending } from './useSpending.ts';
