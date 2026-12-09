// El esquema de entrar con sus migraciones: lo usan el módulo al registrarse y `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createSignIn } from './migrations/001-sign-in.ts';

export const signInSchema: ModuleSchema = {
  schema: 'sign_in',
  migrations: { '001': createSignIn },
};
