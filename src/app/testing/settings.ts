// Configuración en las pruebas de la aplicación: lo que contesta `GET /api/settings`, con lo que cada
// prueba cambie, y abrirla desde Más.
import type { ServicesView } from '@super-tickets/shared/contracts/services';
import type { SettingsResponse } from '@super-tickets/shared/contracts/settings';
import { frameKit } from '../views/standard/app/frame-kit.ts';
import { openSignedIn } from './open.ts';
import { fakeServer, type Routes } from './server.ts';

export const settingsPath = '/api/settings';

const none = { value: null, source: 'none' } as const;
const noSecret = { last4: null, source: 'none' } as const;

// Los servicios sin configurar, con la clave maestra; la prueba cambia lo que necesita.
export const servicesAnswer = (change: Partial<ServicesView> = {}): ServicesView => ({
  canSave: true,
  models: ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'],
  ai: { apiKey: noSecret, model: none },
  mail: {
    host: none,
    user: none,
    password: noSecret,
    receiptsAddress: none,
    ownerAddress: none,
    missing: ['host', 'user', 'password', 'receiptsAddress', 'ownerAddress'],
  },
  ...change,
});

export const settingsAnswer = (change: Partial<SettingsResponse> = {}): SettingsResponse => ({
  balanceToleranceCents: 10_000,
  toleranceVersion: 1,
  receiptsAddress: null,
  readingCostThisMonthMicroUsd: 0,
  readingCountThisMonth: 0,
  devices: { today: '2026-12-08', canTrustThisDevice: false, trustedDevices: [] },
  services: servicesAnswer(),
  ...change,
});

// Configuración abierta desde Más; si la prueba no dice qué contesta, la de arriba.
export async function openSettings(routes: Routes = {}, options: { phone?: boolean } = {}) {
  const server = fakeServer({ [`GET ${settingsPath}`]: [200, settingsAnswer()], ...routes });
  await openSignedIn(options);
  await frameKit.go('Más');
  await frameKit.openSettings();
  return server;
}
