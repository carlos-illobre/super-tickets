// El esquema de los tickets en curso con sus migraciones: lo usan el módulo al registrarse y
// `pnpm db:types`.
import type { ModuleSchema } from '@carlos-illobre/storage';
import { createReceiptUpload } from './migrations/001-receipt-upload.ts';
import { createNotices } from './migrations/002-notices.ts';
import { addDuplicates } from './migrations/003-duplicates.ts';
import { addMail } from './migrations/004-mail.ts';
import { addMailNotices } from './migrations/005-mail-notices.ts';

export const receiptUploadSchema: ModuleSchema = {
  schema: 'receipt_upload',
  migrations: {
    '001': createReceiptUpload,
    '002': createNotices,
    '003': addDuplicates,
    '004': addMail,
    '005': addMailNotices,
  },
};
