// El esquema de los productos con sus migraciones: lo usan el módulo al registrarse y `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createProductsSchema } from './migrations/001-products.ts';
import { addOrphanedAt } from './migrations/002-orphaned.ts';
import { addSearchIndex } from './migrations/003-search.ts';

export const productsSchema: ModuleSchema = {
  schema: 'products',
  migrations: { '001': createProductsSchema, '002': addOrphanedAt, '003': addSearchIndex },
};
