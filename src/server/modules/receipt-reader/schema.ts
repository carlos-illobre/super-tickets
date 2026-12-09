// El esquema del lector de tickets con sus migraciones: lo usan el módulo al registrarse y
// `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createReceiptReader } from './migrations/001-receipt-reader.ts';

export const receiptReaderSchema: ModuleSchema = {
  schema: 'receipt_reader',
  migrations: { '001': createReceiptReader },
};
