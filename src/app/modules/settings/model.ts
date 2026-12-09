// La fachada del módulo settings para la vista (ADR-005): por ahora, los celulares con la huella y
// los textos de Configuración.
export { texts } from './texts.ts';
export {
  type DeviceRow,
  type TrustedDevicesModel,
  useTrustedDevices,
} from './useTrustedDevices.ts';
