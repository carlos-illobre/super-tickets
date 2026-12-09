// El contrato entre la plataforma y cada módulo del servidor (ADR-003): lo que un módulo recibe al
// registrarse y lo que tiene que dar.
import type { Clock, Http, Shutdown } from '@carlos-illobre/server-kit';
import type { ModuleSchema } from '@carlos-illobre/storage';
import type { Kysely } from 'kysely';
import type { Config } from './config.ts';

// Lo que la plataforma le da a cada módulo al registrarlo.
export type Platform = {
  config: Config;
  db: Kysely<unknown>;
  clock: Clock;
  http: Http;
  // Las tareas largas (leer un ticket): el apagado las espera.
  tasks: Shutdown;
};

// Un módulo del servidor: su esquema, si guarda algo, y su registro (rutas, eventos que escucha).
export type ServerModule = {
  name: string;
  schema?: ModuleSchema;
  register(platform: Platform): void | Promise<void>;
};
