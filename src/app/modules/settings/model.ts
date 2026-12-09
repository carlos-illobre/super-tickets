// La fachada del módulo settings para la vista (ADR-005): Configuración, lo que cuesta leer tickets
// y los textos.

export type { CostRow } from './rules.ts';
export { texts } from './texts.ts';
export { type ReadingCostsModel, useReadingCosts } from './useReadingCosts.ts';
export {
  type CostsSummaryModel,
  type MailModel,
  type SettingsModel,
  useSettings,
} from './useSettings.ts';
export type { ToleranceModel, ToleranceSheetModel } from './useTolerance.ts';
export type { DeviceRow, TrustedDevicesModel } from './useTrustedDevices.ts';
