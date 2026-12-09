// El botón de Google Identity Services, dentro de su marco (frame.ts): lo dibuja Google, en el idioma
// del navegador, y devuelve el pase que verifica el servidor. El script se baja recién cuando se
// muestra la entrada con Google (ADR-012).
import type { ShowGoogle } from './messages.ts';

// La única dirección del script de Google; la política de contenido del marco no acepta otra.
export const googleScriptUrl = 'https://accounts.google.com/gsi/client';

type GoogleId = {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (response: { credential: string }) => void;
    ux_mode: 'popup';
  }): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
  disableAutoSelect(): void;
};

type WithGoogle = { google?: { accounts: { id: GoogleId } } };

let loading: Promise<void> | undefined;

function load(): Promise<void> {
  const pending =
    loading ??
    new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = googleScriptUrl;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('google'));
      document.head.append(script);
    }).catch((error: unknown) => {
      // Sin conexión no carga: la próxima vez se vuelve a intentar.
      loading = undefined;
      throw error;
    });
  loading = pending;
  return pending;
}

// Google pide sus estilos aparte: sin ellos se ve una G enorme. El botón se da por dibujado cuando
// llegaron, o pasado `waitMs`, así no se ve ningún salto.
function stylesLoaded(waitMs: number): Promise<void> {
  const styles = document.getElementById('googleidentityservice') as HTMLLinkElement | null;
  if (!styles || styles.sheet) return Promise.resolve();
  return new Promise((resolve) => {
    styles.addEventListener('load', () => resolve(), { once: true });
    styles.addEventListener('error', () => resolve(), { once: true });
    setTimeout(resolve, waitMs);
  });
}

// Dibuja el botón dentro del elemento y dice si lo dibujó: si Google no carga (sin conexión), no.
export async function showGoogleButton(
  element: HTMLElement,
  show: ShowGoogle,
  onCredential: (credential: string) => void,
  waitMs = 1500,
): Promise<boolean> {
  const loaded = await load().then(
    () => true,
    () => false,
  );
  const google = (globalThis as WithGoogle).google?.accounts.id;
  if (!(loaded && google)) return false;
  if (show.forgetChoice) google.disableAutoSelect();
  google.initialize({
    client_id: show.clientId,
    nonce: show.nonce,
    callback: (response) => onCredential(response.credential),
    ux_mode: 'popup',
  });
  google.renderButton(element, {
    theme: show.theme,
    shape: 'pill',
    size: 'large',
    text: 'continue_with',
    width: show.width,
  });
  await stylesLoaded(waitMs);
  return true;
}
