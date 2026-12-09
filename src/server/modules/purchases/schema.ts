// El esquema de las compras con sus migraciones: lo usan el módulo al registrarse y `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createPurchasesSchema } from './migrations/001-purchases.ts';

export const purchasesSchema: ModuleSchema = {
  schema: 'purchases',
  migrations: { '001': createPurchasesSchema },
};
