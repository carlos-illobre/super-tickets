// La fachada del módulo settings para la vista (ADR-005): por ahora, lo que cuesta leer tickets, los
// celulares con la huella y los textos de Configuración.

export type { CostRow } from './rules.ts';
export { texts } from './texts.ts';
export {
  type CostsSummaryModel,
  type ReadingCostsModel,
  useCostsSummary,
  useReadingCosts,
} from './useReadingCosts.ts';
export {
  type DeviceRow,
  type TrustedDevicesModel,
  useTrustedDevices,
} from './useTrustedDevices.ts';
