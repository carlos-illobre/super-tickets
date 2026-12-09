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
import { More } from './app/More.tsx';
import { OfflineBanner } from './app/OfflineBanner.tsx';
import { TabBar } from './app/TabBar.tsx';
import { Purchase } from './purchases/Purchase.tsx';
import { Purchases } from './purchases/Purchases.tsx';
import { Camera } from './receipt-upload/Camera.tsx';
import { Duplicate } from './receipt-upload/Duplicate.tsx';
import { Review } from './receipt-upload/Review.tsx';
import { ReadingCosts } from './settings/ReadingCosts.tsx';
import { Settings } from './settings/Settings.tsx';
import { OfferPasskey } from './sign-in/OfferPasskey.tsx';
import { SignIn } from './sign-in/SignIn.tsx';
import { Toast } from './ui/Toast.tsx';

const screens = {
  home: () => <Home />,
  purchases: () => <Purchases />,
  purchasesOf: () => <Purchases />,
  more: () => <More />,
  settings: (shell: ShellModel) => <Settings shell={shell} />,
  readingCosts: (shell: ShellModel) => <ReadingCosts shell={shell} />,
  camera: () => <Camera />,
  purchase: (shell: ShellModel) => <Purchase shell={shell} />,
  review: (shell: ShellModel) => <Review shell={shell} />,
  duplicate: (shell: ShellModel) => <Duplicate shell={shell} />,
};

// La cámara ocupa toda la pantalla, sin el menú (03 · pantalla 1). El canal de los tickets lo pide
// el marco, así sus avisos llegan en cualquier pantalla.
function Frame({ shell }: { shell: ShellModel }) {
  useReceiptChannel();
  return shell.screen === 'camera' ? (
    screens.camera()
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
