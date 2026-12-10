// Las pruebas de punta a punta (ADR-006): no van en pnpm check, se corren antes de cerrar cada
// entrega: la aplicación armada con Vite, servida tal cual la sirve el Caddy, en un celular, con el
// servidor de verdad y un Google de prueba. El navegador puede venir de la instalación de Playwright o de PLAYWRIGHT_CHROMIUM
// (las máquinas que ya tienen uno).
import { defineConfig, devices } from '@playwright/test';
import { e2eNow } from './now.ts';

const executablePath = process.env.PLAYWRIGHT_CHROMIUM;

export default defineConfig({
  testDir: '.',
  forbidOnly: !!process.env.CI,
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://127.0.0.1:4173',
    // El service worker atiende los pedidos por su cuenta y la prueba no podría poner las cabeceras.
    serviceWorkers: 'block',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  // La aplicación armada, que manda /api al servidor (vite.config.ts), y el servidor de las pruebas de
  // punta a punta, con su Google de prueba y su reloj desde `e2eNow`.
  webServer: [
    {
      command:
        'pnpm --filter @super-tickets/app build && pnpm --filter @super-tickets/app preview --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      cwd: '../..',
    },
    {
      command: 'node src/server/testing/e2e.ts',
      env: { E2E_NOW: e2eNow },
      url: 'http://127.0.0.1:3000/api/health',
      reuseExistingServer: false,
      cwd: '../..',
    },
  ],
});
