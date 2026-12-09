// «¿Usar la huella en este celular?» (01 · pantalla 2; maqueta 3): una vez, después de entrar con
// Google en un celular que puede usarla.
import { type OfferPasskeyModel, texts } from '../../../modules/sign-in/model.ts';
import { Icon } from '../ui/Icon.tsx';
import '../ui/Button.css';
import './SignIn.css';

export const OfferPasskey = ({ model }: { model: OfferPasskeyModel }) => (
  <main class="signin">
    <div class="signin-top">
      <div class="offer-finger">
        <Icon name="finger" />
      </div>
      <h1 class="offer-title">{texts.offerTitle}</h1>
      <p class="offer-text">{texts.offerText}</p>
    </div>
    <div class="signin-actions">
      <button type="button" class="btn primary block" disabled={model.busy} onClick={model.accept}>
        {texts.yes}
      </button>
      <button type="button" class="btn block" disabled={model.busy} onClick={model.notNow}>
        {texts.notNow}
      </button>
    </div>
  </main>
);
