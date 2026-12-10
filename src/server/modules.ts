// Los módulos del servidor, en el orden en que migran y se registran (arquitectura, «El código»).
// Cada uno se suma en la tarea que lo construye. Las opciones cambian lo de afuera: el lector de
// tickets elegido (main.ts conecta el adaptador; las pruebas, uno armado), las llaves de Google, el
// buzón de los tickets por mail y lo de los servicios que viene de los adaptadores.
// Acá se conectan los puertos que cortan los ciclos (`ReadingCosts`, `PurchaseSummaries`,
// `PurchaseFacts`, `TrustedDevices`, `Confirmations`), el bus de los eventos de las compras, que
// publica purchases y escucha receipt-reader, y los de los productos y las sucursales, que publican
// products y stores al unir y escucha purchases.
import { createEvents } from '@carlos-illobre/server-kit';
import { analysisModule } from './modules/analysis/index.ts';
import { appModule } from './modules/app/index.ts';
import { exportModule } from './modules/export/index.ts';
import { type ProductEvents, productsModule } from './modules/products/index.ts';
import { type PurchaseEvents, type Purchases, purchasesModule } from './modules/purchases/index.ts';
import { type ReceiptReader, receiptReaderModule } from './modules/receipt-reader/index.ts';
import { type MailOptions, receiptUploadModule } from './modules/receipt-upload/index.ts';
import { type ServiceChecks, settingsModule } from './modules/settings/index.ts';
import { type SignInOptions, signInModule } from './modules/sign-in/index.ts';
import { type StoreEvents, storesModule } from './modules/stores/index.ts';
import type { ServerModule } from './platform/modules.ts';

export type ModulesOptions = {
  receiptReader: ReceiptReader;
  signIn?: SignInOptions;
  // El buzón de los tickets por mail, si main.ts lo conecta.
  mail?: MailOptions;
  // Lo de los servicios que viene de los adaptadores (ADR-018): los modelos con precio del lector y
  // cómo probar la clave de la IA y la casilla.
  services: { aiModels: readonly string[]; checks: ServiceChecks };
};

// Lo que settings, stores y products leen de las compras: se pide recién al contestar, cuando
// `purchases` ya está armado.
const factsOf = (purchases: () => Purchases) => ({
  summaries: (ids: string[]) => purchases().summaries(ids),
  stores: {
    storeStats: (ids: string[] | null) => purchases().storeStats(ids),
    branchStats: (id: string) => purchases().branchStats(id),
  },
  products: {
    productStats: (ids: string[]) => purchases().productStats(ids),
    itemsOfProduct: (id: string) => purchases().itemsOfProduct(id),
  },
});

// Cada módulo con su fachada, conectados entre sí.
function wireFacades(options: ModulesOptions) {
  const events = createEvents<PurchaseEvents>();
  const reading = receiptReaderModule({ reader: options.receiptReader, purchaseEvents: events });
  const facts = factsOf(() => purchases.purchases);
  const signIn = signInModule(options.signIn);
  const settings = settingsModule({
    costs: reading.reading,
    purchases: { summaries: facts.summaries },
    devices: signIn.devices,
    confirmations: signIn.confirmations,
    ...options.services,
  });
  const [storeEvents, productEvents] = [createEvents<StoreEvents>(), createEvents<ProductEvents>()];
  const stores = storesModule({ facts: facts.stores, events: storeEvents });
  const products = productsModule({
    stores: stores.stores,
    events: productEvents,
    facts: facts.products,
  });
  const purchases = purchasesModule({
    events,
    stores: stores.stores,
    products: products.products,
    productEvents,
    storeEvents,
    settings: settings.settings,
  });
  const saveDeps = { purchases: purchases.purchases, settings: settings.settings };
  const upload = receiptUploadModule(
    reading.reading,
    { ...saveDeps, stores: stores.stores },
    options.mail,
  );
  const analysis = analysisModule({ purchases: purchases.purchases, products: products.products });
  return { signIn, settings, reading, stores, products, purchases, upload, analysis };
}

// Los módulos y las fachadas que las pruebas usan directo.
export function wireModules(options: ModulesOptions) {
  const { signIn, settings, reading, stores, products, purchases, upload, analysis } =
    wireFacades(options);
  const modules: ServerModule[] = [
    signIn.module,
    settings.module,
    reading.module,
    stores.module,
    products.module,
    purchases.module,
    upload.module,
    analysis.module,
    exportModule({ purchases: purchases.purchases }),
    appModule({
      upload: upload.upload,
      purchases: purchases.purchases,
      analysis: analysis.analysis,
      settings: settings.settings,
    }),
  ];
  return { modules, purchases: purchases.purchases, settings: settings.settings };
}

export const createModules = (options: ModulesOptions): ServerModule[] =>
  wireModules(options).modules;
