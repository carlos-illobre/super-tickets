// El esquema de los tickets en curso con sus migraciones: lo usan el módulo al registrarse y
// `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createReceiptUpload } from './migrations/001-receipt-upload.ts';

export const receiptUploadSchema: ModuleSchema = {
  schema: 'receipt_upload',
  migrations: { '001': createReceiptUpload },
};
