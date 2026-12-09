// Arma el servidor a partir de la configuración: abre la base y la auditoría, migra cada módulo en su
// esquema, arma HTTP con lo común de todos los pedidos (server-kit), la salud, la puerta de la sesión
// y registra los módulos. Aparte de main.ts para probarlo sin abrir un puerto.
import { createAudit } from '@carlos-illobre/audit';
import { createImagesClient, type Images } from '@carlos-illobre/images';
import {
  addHealth,
  type Clock,
  createHttp,
  createRateLimiter,
  createShutdown,
  systemClock,
} from '@carlos-illobre/server-kit';
import { diskFiles, type FileStore, migrate, openDatabase, ping } from '@carlos-illobre/storage';
import { contractHeader } from '@supermercado/shared/contracts';
import { timeZone } from '@supermercado/shared/time';
import type { Config } from './platform/config.ts';
import type { Platform, ServerModule } from './platform/modules.ts';
import { createSessionGate } from './platform/session.ts';
import { platformSettings } from './platform/settings.ts';

// Lo de afuera que las pruebas cambian: el reloj, el almacén de archivos y las imágenes.
export type ServerOptions = {
  clock?: Clock;
  onQuery?: () => void;
  files?: FileStore;
  images?: Images;
};

// El almacén de las fotos y el contenedor que las abre (ADR-011), salvo que la prueba dé los suyos.
const photos = (config: Config, outside: Pick<ServerOptions, 'files' | 'images'>) => ({
  files: outside.files ?? diskFiles(config.FILES_PATH),
  images:
    outside.images ??
    createImagesClient({ url: config.IMAGES_URL, timeMs: platformSettings.imagesTimeMs }),
});

export async function createServer(
  config: Config,
  modules: readonly ServerModule[],
  { clock = systemClock, onQuery, ...outside }: ServerOptions = {},
) {
  const db = await openDatabase<unknown>(config.DATABASE_URL, onQuery);
  await migrate(
    db,
    modules.flatMap((module) => (module.schema ? [module.schema] : [])),
  );
  const sessions = createSessionGate();
  const limiter = createRateLimiter(clock);
  const http = createHttp({
    publicOrigin: config.PUBLIC_ORIGIN,
    contract: { header: contractHeader, minimum: platformSettings.minContractVersion },
    bodyLimitBytes: platformSettings.bodyLimitBytes,
    limiter,
    requests: platformSettings.requests,
    // Por sesión; sin una sesión conocida, por dirección.
    limitKey: (c) => sessions.knownId(c) ?? c.get('ipAddress'),
    trustedProxy: config.TRUSTED_PROXY,
  });
  addHealth(http, config.VERSION, () => ping(db));
  const audit = createAudit({ path: config.AUDIT_PATH, now: () => clock.now(), timeZone });
  const tasks = createShutdown();
  const platform: Platform = {
    ...{ config, db, clock, http, tasks, sessions, limiter, audit },
    ...photos(config, outside),
  };
  for (const module of modules) await module.register(platform);

  // Deja de tomar tareas, espera las que están en curso (ADR-003) y cierra la base y la auditoría.
  const close = async (waitMs = platformSettings.shutdownWaitMs) => {
    await tasks.drain(waitMs);
    audit.close();
    await db.destroy();
  };
  return { http, platform, close };
}
