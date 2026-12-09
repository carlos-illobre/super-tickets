// Arma el servidor a partir de la configuración: abre la base, migra cada módulo en su esquema, arma
// HTTP con lo común de todos los pedidos (server-kit), la salud, y registra los módulos. Aparte de
// main.ts para probarlo sin abrir un puerto.
import {
  addHealth,
  type Clock,
  createHttp,
  createRateLimiter,
  createShutdown,
  systemClock,
} from '@carlos-illobre/server-kit';
import { migrate, openDatabase, ping } from '@carlos-illobre/storage';
import { contractHeader } from '@supermercado/shared/contracts';
import type { Config } from './platform/config.ts';
import type { Platform, ServerModule } from './platform/modules.ts';
import { platformSettings } from './platform/settings.ts';

export type ServerOptions = { clock?: Clock; onQuery?: () => void };

export async function createServer(
  config: Config,
  modules: readonly ServerModule[],
  { clock = systemClock, onQuery }: ServerOptions = {},
) {
  const db = await openDatabase<unknown>(config.DATABASE_URL, onQuery);
  await migrate(
    db,
    modules.flatMap((module) => (module.schema ? [module.schema] : [])),
  );
  const http = createHttp({
    publicOrigin: config.PUBLIC_ORIGIN,
    contract: { header: contractHeader, minimum: platformSettings.minContractVersion },
    bodyLimitBytes: platformSettings.bodyLimitBytes,
    limiter: createRateLimiter(clock),
    requests: platformSettings.requests,
    // Por sesión desde que se puede entrar (T010); hasta entonces, por dirección.
    limitKey: (c) => c.get('ipAddress'),
    trustedProxy: config.TRUSTED_PROXY,
  });
  addHealth(http, config.VERSION, () => ping(db));
  const tasks = createShutdown();
  const platform: Platform = { config, db, clock, http, tasks };
  for (const module of modules) await module.register(platform);

  // Deja de tomar tareas, espera las que están en curso (ADR-003) y cierra la base.
  const close = async (waitMs = platformSettings.shutdownWaitMs) => {
    await tasks.drain(waitMs);
    await db.destroy();
  };
  return { http, platform, close };
}
