// La fachada de los tickets en curso (diseño de receipt-upload): el módulo con su esquema, sus rutas
// y el tema del canal en tiempo real, y lo que usa Inicio (los tickets en curso y los avisos). Lee
// con la fachada de receipt-reader y guarda lo que cierra con la de purchases.
import {
  type Notice,
  type PendingReceipt,
  receiptChanged,
  receiptUploadTopic,
} from '@supermercado/shared/contracts/receipt-upload';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import { createUploadContext, type UploadContext } from './context.ts';
import { addDuplicateRoutes } from './duplicate.ts';
import { addReviewRoutes } from './review.ts';
import { addRoutes } from './routes.ts';
import type { SaveDeps } from './save.ts';
import { receiptUploadSchema } from './schema.ts';

export type ReceiptUpload = {
  pending(): Promise<{ receipts: PendingReceipt[]; notices: Notice[] }>;
};

export function receiptUploadModule(reading: ReceiptReading, deps: SaveDeps) {
  let ctx: UploadContext | undefined;
  const upload: ReceiptUpload = { pending: () => (ctx as UploadContext).pending() };
  const module: ServerModule = {
    name: 'receipt-upload',
    schema: receiptUploadSchema,
    async register(platform: Platform) {
      platform.realtime.topic(receiptUploadTopic, receiptChanged);
      ctx = createUploadContext(platform, reading, deps);
      addRoutes(platform, ctx);
      addReviewRoutes(platform, ctx);
      addDuplicateRoutes(platform, ctx);
      await ctx.recover();
    },
  };
  return { module, upload };
}
