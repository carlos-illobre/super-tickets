// El contrato entre la plataforma y cada módulo del servidor (ADR-003): lo que un módulo recibe al
// registrarse y lo que tiene que dar.
import type { Audit } from '@carlos-illobre/audit';
import type { Images } from '@carlos-illobre/images';
import type { EventShape } from '@carlos-illobre/realtime/server';
import type { Clock, Http, RateLimiter, Shutdown } from '@carlos-illobre/server-kit';
import type { FileStore, ModuleSchema } from '@carlos-illobre/storage';
import type { Kysely } from 'kysely';
import type { Config } from './config.ts';
import type { Jobs } from './jobs.ts';
import type { SessionGate } from './session.ts';

// Lo que la plataforma le da a cada módulo al registrarlo.
export type Platform = {
  config: Config;
  db: Kysely<unknown>;
  clock: Clock;
  http: Http;
  // Las tareas largas (leer un ticket): el apagado las espera.
  tasks: Shutdown;
  // Las tareas de cada minuto, que corren también al arrancar.
  jobs: Jobs;
  // La sesión de cada pedido: `sessions.required` es el paso de las rutas que la exigen.
  sessions: SessionGate;
  // El mismo contador de pedidos de la plataforma, para los topes propios de un módulo.
  limiter: RateLimiter;
  audit: Audit;
  // Las fotos de los tickets en curso, por su huella, y el contenedor aislado que las abre (ADR-011).
  files: FileStore;
  images: Images;
  // El canal en tiempo real (ADR-017): declarar un tema y publicar en él.
  realtime: {
    topic(name: string, shape: EventShape): void;
    publish(name: string, data: unknown): number;
  };
};

// Un módulo del servidor: su esquema, si guarda algo, y su registro (rutas, eventos que escucha).
export type ServerModule = {
  name: string;
  schema?: ModuleSchema;
  register(platform: Platform): void | Promise<void>;
};
