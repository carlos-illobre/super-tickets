// La página del marco del botón de Google (google-button.html): espera que la aplicación le diga
// qué dibujar, lo dibuja y le pasa a la aplicación si quedó dibujado y el pase de Google.
import { showGoogleButton } from './button.ts';
import { type FromFrame, messageFrom, type ToFrame } from './messages.ts';

export function startGoogleFrame(place: HTMLElement, app: Window): void {
  const tell = (message: FromFrame) => app.postMessage(message, location.origin);
  addEventListener('message', (event) => {
    const message = messageFrom<ToFrame>(event, app);
    if (message?.type !== 'show') return;
    void showGoogleButton(place, message, (credential) =>
      tell({ type: 'credential', credential }),
    ).then((drawn) => tell({ type: drawn ? 'drawn' : 'failed' }));
  });
  tell({ type: 'ready' });
}
