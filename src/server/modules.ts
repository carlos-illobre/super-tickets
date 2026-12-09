// Los módulos del servidor, en el orden en que migran y se registran (arquitectura, «El código»).
// Cada uno se suma en la tarea que lo construye. Las opciones cambian lo de afuera: el lector de
// tickets elegido (main.ts conecta el adaptador; las pruebas, uno armado) y las llaves de Google.
// Acá se conectan los puertos que cortan los ciclos (`ReadingCosts`, `PurchaseSummaries`,
// `PurchaseFacts`), el bus de los eventos de las compras, que publica purchases y escucha
// receipt-reader, y el de los productos, que publica products al unir y escucha purchases.
import { createEvents } from '@carlos-illobre/server-kit';
import { analysisModule } from './modules/analysis/index.ts';
import { appModule } from './modules/app/index.ts';
import { type ProductEvents, productsModule } from './modules/products/index.ts';
import { type PurchaseEvents, purchasesModule } from './modules/purchases/index.ts';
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

// Los módulos y las fachadas que las pruebas usan directo.
export function wireModules(options: ModulesOptions) {
  const events = createEvents<PurchaseEvents>();
  const reading = receiptReaderModule({ reader: options.receiptReader, purchaseEvents: events });
  // Las compras se piden recién al contestar, cuando `purchases` ya está armado.
  const settings = settingsModule(reading.reading, {
    summaries: (ids) => purchases.purchases.summaries(ids),
  });
  const stores = storesModule();
  const productEvents = createEvents<ProductEvents>();
  // Lo que products lee de las compras, pedido recién al contestar.
  const products = productsModule({
    stores: stores.stores,
    events: productEvents,
    facts: {
      productStats: (ids) => purchases.purchases.productStats(ids),
      itemsOfProduct: (id) => purchases.purchases.itemsOfProduct(id),
    },
  });
  const purchases = purchasesModule({
    events,
    stores: stores.stores,
    products: products.products,
    productEvents,
    settings: settings.settings,
  });
  const upload = receiptUploadModule(reading.reading, {
    purchases: purchases.purchases,
    settings: settings.settings,
    stores: stores.stores,
  });
  const analysis = analysisModule({ purchases: purchases.purchases, products: products.products });
  const modules: ServerModule[] = [
    signInModule(options.signIn),
    settings.module,
    reading.module,
    stores.module,
    products.module,
    purchases.module,
    upload.module,
    analysis.module,
    appModule({
      upload: upload.upload,
      purchases: purchases.purchases,
      analysis: analysis.analysis,
    }),
  ];
  return { modules, purchases: purchases.purchases };
}

export const createModules = (options: ModulesOptions): ServerModule[] =>
  wireModules(options).modules;
