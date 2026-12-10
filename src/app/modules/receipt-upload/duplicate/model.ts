// La fachada de un ticket repetido para la vista (ADR-005): su modelo y sus textos. Aparte de
// model.ts, así se baja recién al abrirlo.
export { duplicateTexts } from './texts.ts';
export { type DuplicateModel, useDuplicate } from './useDuplicate.ts';
export type { DuplicateRow, DuplicateView } from './view.ts';
