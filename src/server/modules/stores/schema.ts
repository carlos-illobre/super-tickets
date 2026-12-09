// El esquema de los comercios con sus migraciones: lo usan el módulo al registrarse y
// `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createStoresSchema } from './migrations/001-stores.ts';

export const storesSchema: ModuleSchema = {
  schema: 'stores',
  migrations: { '001': createStoresSchema },
};
