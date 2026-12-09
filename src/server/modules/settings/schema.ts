// El esquema de los ajustes con sus migraciones: lo usan el módulo al registrarse y `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createSettings } from './migrations/001-settings.ts';

export const settingsSchema: ModuleSchema = {
  schema: 'settings',
  migrations: { '001': createSettings },
};
