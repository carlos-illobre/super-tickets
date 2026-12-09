// La fachada del módulo analysis para la vista (ADR-005): el gasto del mes, Gastos y sus textos.
export type { SpendingCardView } from './rules.ts';
export type { Bar, InflationRow, MonthRow, SelectedView, SpendingView } from './spending.ts';
export { texts } from './texts.ts';
export { type SpendingModel, useSpending } from './useSpending.ts';
