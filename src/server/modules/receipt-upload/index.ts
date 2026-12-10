// La fachada de los tickets en curso (diseño de receipt-upload): el módulo con su esquema, sus rutas
// y el tema del canal en tiempo real, y lo que usa Inicio (los tickets en curso y los avisos). Lee
// con la fachada de receipt-reader y guarda lo que cierra con la de purchases. Escucha el buzón que
// le da main.ts (el puerto `Mailbox`), con la cuenta que da settings.
import {
  type Notice,
  type PendingReceipt,
  receiptChanged,
  receiptUploadTopic,
} from '@super-tickets/shared/contracts/receipt-upload';
import type { Platform, ServerModule } from '../../platform/modules.ts';
import type { ReceiptReading } from '../receipt-reader/index.ts';
import { createUploadContext, type UploadContext } from './context.ts';
import { addDuplicateRoutes } from './duplicate.ts';
import { listenMail, type MailOptions } from './mail.ts';
import { createMailTaker } from './mail-tickets.ts';
import { addReviewRoutes } from './review.ts';
import { addRoutes } from './routes.ts';
import type { SaveDeps } from './save.ts';
import { receiptUploadSchema } from './schema.ts';

export type ReceiptUpload = {
  pending(): Promise<{ receipts: PendingReceipt[]; notices: Notice[] }>;
};

export type { Mailbox, MailboxSource, MailHandlers, MailOptions } from './mail.ts';

export function receiptUploadModule(reading: ReceiptReading, deps: SaveDeps, mail?: MailOptions) {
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
      listenMail(platform, mail, createMailTaker(platform, ctx), deps.settings);
    },
  };
  return { module, upload };
}
