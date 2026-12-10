// El esquema de los ajustes con sus migraciones: lo usan el módulo al registrarse y `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createSettings } from './migrations/001-settings.ts';
import { createServices } from './migrations/002-services.ts';

export const settingsSchema: ModuleSchema = {
  schema: 'settings',
  migrations: { '001': createSettings, '002': createServices },
};
