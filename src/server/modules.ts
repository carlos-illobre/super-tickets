// Los módulos del servidor, en el orden en que migran y se registran (arquitectura, «El código»).
// Cada uno se suma en la tarea que lo construye. Las opciones cambian lo de afuera: el lector de
// tickets elegido (main.ts conecta el adaptador; las pruebas, uno armado) y las llaves de Google.
import { appModule } from './modules/app/index.ts';
import { productsModule } from './modules/products/index.ts';
import { type ReceiptReader, receiptReaderModule } from './modules/receipt-reader/index.ts';
import { receiptUploadModule } from './modules/receipt-upload/index.ts';
import { settingsModule } from './modules/settings/index.ts';
import { type SignInOptions, signInModule } from './modules/sign-in/index.ts';
import { storesModule } from './modules/stores/index.ts';
import type { ServerModule } from './platform/modules.ts';

export type ModulesOptions = {
  receiptReader: ReceiptReader;
  signIn?: SignInOptions;
};

export function createModules(options: ModulesOptions): ServerModule[] {
  const reading = receiptReaderModule({ reader: options.receiptReader });
  const settings = settingsModule(reading.reading);
  const upload = receiptUploadModule(reading.reading);
  const stores = storesModule();
  const products = productsModule();
  return [
    signInModule(options.signIn),
    settings.module,
    reading.module,
    stores.module,
    products.module,
    upload.module,
    appModule(upload.upload),
  ];
}
