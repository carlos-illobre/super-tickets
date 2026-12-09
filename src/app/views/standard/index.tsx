// La vista de la maqueta 3 (ADR-005): dibuja los modelos de los módulos. main.ts la monta. Sin
// entrar, solo la pantalla para entrar (01 · R1.3); después de Google, una vez, «¿Usar la huella?».
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/base.css';
import { useShell } from '../../modules/app/model.ts';
import { useOfferPasskey } from '../../modules/sign-in/model.ts';
import { Home } from './app/Home.tsx';
import { OfferPasskey } from './sign-in/OfferPasskey.tsx';
import { SignIn } from './sign-in/SignIn.tsx';
import { Toast } from './ui/Toast.tsx';

export function StandardApp() {
  const shell = useShell();
  const offer = useOfferPasskey();
  if (!shell.signedIn) return <SignIn />;
  if (offer.visible) return <OfferPasskey model={offer} />;
  return (
    <>
      <Home />
      <Toast shell={shell} />
    </>
  );
}
