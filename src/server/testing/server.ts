// El servidor de prueba (ADR-006): PGlite en memoria, el reloj fijo en la fecha de los escenarios
// (hoy: 08/12/2026) y un pedido como los manda la aplicación. Cuenta las consultas de la base.
import { inMemoryAudit } from '@carlos-illobre/audit';
import type { Images } from '@carlos-illobre/images';
import { localImages } from '@carlos-illobre/images/local';
import { fixedClock } from '@carlos-illobre/server-kit';
import { inMemoryUrl, memoryFiles } from '@carlos-illobre/storage';
import { contractHeader, contractVersion } from '@super-tickets/shared/contracts';
import { createServer } from '../app.ts';
import { createModules } from '../modules.ts';
import type { Config } from '../platform/config.ts';
import type { ServerModule } from '../platform/modules.ts';
import { scriptedReader } from './reader.ts';
import { testServices } from './services.ts';

export const testConfig: Config = {
  VERSION: 'test',
  PORT: 3000,
  PUBLIC_ORIGIN: 'https://super-tickets.test',
  DATABASE_URL: inMemoryUrl,
  TRUSTED_PROXY: '172.30.0.10',
  AUDIT_PATH: inMemoryAudit,
  GOOGLE_CLIENT_ID: 'cliente-de-prueba',
  OWNER_GOOGLE_EMAIL: 'carlos@example.com',
  RECEIPT_READER_MODEL: 'claude-haiku-5-5',
  // Las pruebas usan el almacén en memoria y las imágenes en el mismo proceso.
  FILES_PATH: '/no-se-usa',
  IMAGES_URL: 'http://no-se-usa.test',
};

// Las imágenes, en el mismo proceso; una prueba puede darle las suyas, y sumar configuración (el
// buzón).
export async function testServer(
  modules: ServerModule[] = createModules({
    receiptReader: scriptedReader().reader,
    services: testServices,
  }),
  { images = localImages(), config = {} }: { images?: Images; config?: Partial<Config> } = {},
) {
  const clock = fixedClock(new Date('2026-12-08T15:00:00Z'));
  let queries = 0;
  const files = memoryFiles();
  const server = await createServer({ ...testConfig, ...config }, modules, {
    clock,
    onQuery: () => (queries += 1),
    files,
    images,
  });
  // Un pedido como lo manda la aplicación: con la versión del contrato y, si cambia algo, desde su
  // origen y con JSON.
  const request = (path: string, init: RequestInit = {}) =>
    server.http.request(path, {
      ...init,
      headers: {
        [contractHeader]: String(contractVersion),
        ...(init.method && init.method !== 'GET'
          ? { Origin: testConfig.PUBLIC_ORIGIN, 'Content-Type': 'application/json' }
          : {}),
        ...init.headers,
      },
    });
  return { ...server, clock, files, request, queries: () => queries };
}
