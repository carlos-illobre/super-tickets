// Entrar (01 · pantalla 1; maqueta 2): el logo, el nombre, «Usar la huella» si este celular la tiene
// y el botón de Google, que dibuja Google en su marco. Sin conexión, el aviso y «Reintentar».
import { texts as appTexts, useTheme } from '../../../modules/app/model.ts';
import { texts, useSignIn } from '../../../modules/sign-in/model.ts';
import { Icon } from '../ui/Icon.tsx';
import { Logo } from '../ui/Logo.tsx';
import { ThemeSwitch } from '../ui/ThemeSwitch.tsx';
import '../ui/Button.css';
import './SignIn.css';

export function SignIn() {
  const model = useSignIn();
  const { dark, chooseDark } = useTheme();
  const offline = model.state === 'offline';
  return (
    <main class="signin" aria-label={texts.screen}>
      <div class="signin-theme">
        <ThemeSwitch label={appTexts.darkTheme} dark={dark} onChange={chooseDark} />
      </div>
      <div class="signin-top">
        <Logo />
        <h1>{texts.appName}</h1>
        {model.state === 'rejected' && (
          <p class="err" role="alert">
            <Icon name="alert" />
            <span>{texts.notAllowed}</span>
          </p>
        )}
        {offline && (
          <p class="err quiet" role="status">
            <Icon name="off" />
            <span>{texts.offline}</span>
          </p>
        )}
      </div>
      <div class="signin-actions">
        {model.canUsePasskey && (
          <button
            type="button"
            class="btn primary block"
            disabled={offline || model.state === 'asking-passkey'}
            onClick={model.usePasskey}
          >
            <Icon name="finger" />
            {texts.usePasskey}
          </button>
        )}
        {model.showGoogle && (
          <iframe
            class="signin-google"
            ref={model.googleFrame}
            src={model.googleFramePath}
            title={texts.google}
          />
        )}
        {offline && (
          <button type="button" class="btn block" onClick={model.retry}>
            {texts.retry}
          </button>
        )}
      </div>
    </main>
  );
}
