// La vista de la maqueta 3 (ADR-005): dibuja los modelos de los módulos. main.ts la monta. Sin
// entrar, solo la pantalla para entrar (01 · R1.3); después de Google, una vez, «¿Usar la huella?»;
// adentro, el marco: la franja de sin conexión, la pantalla del destino, el menú y el aviso.
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import { type ShellModel, useShell } from '../../modules/app/model.ts';
import { useReceiptChannel } from '../../modules/receipt-upload/model.ts';
import { useOfferPasskey } from '../../modules/sign-in/model.ts';
import './app/Frame.css';
import { Home } from './app/Home.tsx';
import { Lazy, type LazyScreen } from './app/Lazy.tsx';
import { More } from './app/More.tsx';
import { OfflineBanner } from './app/OfflineBanner.tsx';
import { TabBar } from './app/TabBar.tsx';
import { OfferPasskey } from './sign-in/OfferPasskey.tsx';
import { SignIn } from './sign-in/SignIn.tsx';
import { Toast } from './ui/Toast.tsx';

// Inicio y Más vienen con el arranque; las demás pantallas se bajan recién al abrirlas (ADR-005).
const lazy = (name: string, load: () => Promise<LazyScreen>) => (shell: ShellModel) => (
  <Lazy key={name} load={load} shell={shell} />
);
const purchases = () => import('./purchases/Purchases.tsx').then((loaded) => loaded.Purchases);

const screens = {
  home: () => <Home />,
  purchases: lazy('purchases', purchases),
  purchasesOf: lazy('purchasesOf', purchases),
  spending: lazy('spending', () =>
    import('./analysis/Spending.tsx').then((loaded) => loaded.Spending),
  ),
  inflation: lazy('inflation', () =>
    import('./analysis/InflationSource.tsx').then((loaded) => loaded.InflationSource),
  ),
  accumulated: lazy('accumulated', () =>
    import('./analysis/Accumulated.tsx').then((loaded) => loaded.Accumulated),
  ),
  products: lazy('products', () =>
    import('./products/Products.tsx').then((loaded) => loaded.Products),
  ),
  product: lazy('product', () => import('./products/Product.tsx').then((loaded) => loaded.Product)),
  merge: lazy('merge', () => import('./products/Merge.tsx').then((loaded) => loaded.Merge)),
  more: () => <More />,
  stores: lazy('stores', () => import('./stores/Stores.tsx').then((loaded) => loaded.Stores)),
  store: lazy('store', () => import('./stores/Store.tsx').then((loaded) => loaded.Store)),
  settings: lazy('settings', () =>
    import('./settings/Settings.tsx').then((loaded) => loaded.Settings),
  ),
  export: lazy('export', () => import('./export/Export.tsx').then((loaded) => loaded.Export)),
  readingCosts: lazy('readingCosts', () =>
    import('./settings/ReadingCosts.tsx').then((loaded) => loaded.ReadingCosts),
  ),
  camera: lazy('camera', () =>
    import('./receipt-upload/Camera.tsx').then((loaded) => loaded.Camera),
  ),
  purchase: lazy('purchase', () =>
    import('./purchases/Purchase.tsx').then((loaded) => loaded.Purchase),
  ),
  review: lazy('review', () =>
    import('./receipt-upload/Review.tsx').then((loaded) => loaded.Review),
  ),
  duplicate: lazy('duplicate', () =>
    import('./receipt-upload/Duplicate.tsx').then((loaded) => loaded.Duplicate),
  ),
};

// La cámara ocupa toda la pantalla, sin el menú (03 · pantalla 1). El canal de los tickets lo pide
// el marco, así sus avisos llegan en cualquier pantalla.
function Frame({ shell }: { shell: ShellModel }) {
  useReceiptChannel();
  return shell.screen === 'camera' ? (
    screens.camera(shell)
  ) : (
    <div class="frame">
      <OfflineBanner shell={shell} />
      {screens[shell.screen](shell)}
      <TabBar shell={shell} />
      <Toast shell={shell} />
    </div>
  );
}

export function StandardApp() {
  const shell = useShell();
  const offer = useOfferPasskey();
  if (!shell.signedIn) return <SignIn />;
  if (offer.visible) return <OfferPasskey model={offer} />;
  return <Frame shell={shell} />;
}
