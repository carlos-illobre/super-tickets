// Los servicios en las pruebas del servidor (ADR-018): los modelos con precio del lector de verdad y
// una clave maestra de prueba.
import { prices } from '../adapters/receipt-readers/claude/prices.ts';
import type { Config } from '../platform/config.ts';

export const testServices = { aiModels: Object.keys(prices) };

// 32 bytes fijos en base64: solo para las pruebas.
export const testMasterKey = Buffer.alloc(32, 9).toString('base64');

// Con la clave maestra, para poder guardar.
export const servicesConfig: Partial<Config> = { SERVICES_MASTER_KEY: testMasterKey };
