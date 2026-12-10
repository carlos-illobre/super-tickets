// La fachada de los servicios para la vista (ADR-005): el modelo de la sección y de su hoja, y sus
// textos.
export type { ConfirmModel } from './confirm.ts';
export { texts as servicesTexts } from './texts.ts';
export type {
  ModelChoice,
  ServiceField,
  ServiceRow,
  ServiceSheetModel,
  ServicesModel,
} from './useServices.ts';
