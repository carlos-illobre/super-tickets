// Los servicios en las pruebas del servidor (ADR-018): los modelos con precio del lector de verdad,
// unas pruebas de los servicios de mentira y una clave maestra de prueba.
import { prices } from '../adapters/receipt-readers/claude/prices.ts';
import type { ServiceChecks } from '../modules/settings/index.ts';
import type { Config } from '../platform/config.ts';

// Las pruebas de mentira: anda todo, salvo una clave o una contraseña que terminan en «mala», y
// anotan con qué se probó.
export function fakeChecks() {
  const asked: unknown[] = [];
  const checks: ServiceChecks = {
    ai: async (input) => {
      asked.push(['ai', input]);
      return input.apiKey.endsWith('mala') ? { ok: false, problem: 'rejected-key' } : { ok: true };
    },
    mail: async (account) => {
      asked.push(['mail', account]);
      return account.password.endsWith('mala') ? { ok: false, problem: 'rejected' } : { ok: true };
    },
  };
  return { checks, asked };
}

export const testServices = { aiModels: Object.keys(prices), checks: fakeChecks().checks };

// 32 bytes fijos en base64: solo para las pruebas.
export const testMasterKey = Buffer.alloc(32, 9).toString('base64');

// Con la clave maestra, para poder guardar.
export const servicesConfig: Partial<Config> = { SERVICES_MASTER_KEY: testMasterKey };
