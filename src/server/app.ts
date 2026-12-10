// Arma el servidor a partir de la configuración: abre la base y la auditoría, migra cada módulo en su
// esquema, arma HTTP con lo común de todos los pedidos (server-kit), la salud, la puerta de la sesión
// y registra los módulos. Aparte de main.ts para probarlo sin abrir un puerto.
import { createAudit } from '@carlos-illobre/audit';
import { createImagesClient, type Images } from '@carlos-illobre/images';
import { createHub, openChannel } from '@carlos-illobre/realtime/server';
import {
  addHealth,
  type Clock,
  createHttp,
  createRateLimiter,
  createShutdown,
  type Http,
  systemClock,
} from '@carlos-illobre/server-kit';
import { diskFiles, type FileStore, migrate, openDatabase, ping } from '@carlos-illobre/storage';
import { contractHeader } from '@super-tickets/shared/contracts';
import { timeZone } from '@super-tickets/shared/time';
import type { Config } from './platform/config.ts';
import { createJobs } from './platform/jobs.ts';
import type { Platform, ServerModule } from './platform/modules.ts';
import { createSessionGate, type SessionGate } from './platform/session.ts';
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

// El canal en tiempo real (ADR-017): `/api/realtime?topics=…`, con sesión, y el latido.
function createRealtime(http: Http, sessions: SessionGate) {
  const hub = createHub({ maxPendingBytes: platformSettings.realtime.maxPendingBytes });
  http.get('/api/realtime', sessions.required, (c) => openChannel(hub, c, sessions.of(c).id));
  const beat = setInterval(hub.beat, platformSettings.realtime.beatEveryMs);
  beat.unref();
  return {
    topic: hub.topic,
    publish: hub.publish,
    stop() {
      clearInterval(beat);
      hub.close('server');
    },
  };
}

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
  const realtime = createRealtime(http, sessions);
  const jobs = createJobs(audit, platformSettings.jobsEveryMs);
  const platform: Platform = {
    ...{ config, db, clock, http, tasks, jobs, sessions, limiter, audit, realtime },
    ...photos(config, outside),
  };
  for (const module of modules) await module.register(platform);

  // Deja de tomar tareas, espera las que están en curso (ADR-003) y cierra la base y la auditoría.
  const close = async (waitMs = platformSettings.shutdownWaitMs) => {
    realtime.stop();
    jobs.stop();
    await tasks.drain(waitMs);
    audit.close();
    await db.destroy();
  };
  return { http, platform, close, jobs: { start: jobs.start, run: jobs.run } };
}
