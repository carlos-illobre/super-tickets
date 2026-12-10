// El botón de Google en la pantalla de entrar (ADR-012): cuando la vista monta su marco, pide un
// `nonce` nuevo y le dice al marco qué dibujar; cada pase que llega va a quien lo espera. Después de
// «Salir», Google vuelve a pedir la cuenta.
import { connectGoogleFrame } from '@carlos-illobre/sign-in/browser';
import { theme } from '../../platform/theme.ts';
import { signInApi } from './api.ts';

export const googleFramePath = '/google-button.html';

const forgetKey = 'super-tickets.google-forget';

export const forgetGoogleChoice = (): void => localStorage.setItem(forgetKey, 'yes');

function takeForget(): boolean {
  const forget = localStorage.getItem(forgetKey) !== null;
  localStorage.removeItem(forgetKey);
  return forget;
}

export type GoogleEvents = { credential(credential: string): void; failed(): void };

export function createGoogleEntry(events: GoogleEvents) {
  let frame: HTMLIFrameElement | null = null;
  let connection: ReturnType<typeof connectGoogleFrame> | undefined;

  // Un `nonce` nuevo para el botón: cada uno sirve una sola vez.
  async function show(): Promise<void> {
    if (!frame) return;
    const issued = await signInApi.googleNonce();
    // Mientras tanto la pantalla pudo irse (ya entró).
    if (!(frame && connection)) return;
    if (!issued.ok) return events.failed();
    connection.show({
      ...issued.data,
      width: Math.min(400, frame.clientWidth || 320),
      theme: theme.current() === 'dark' ? 'filled_black' : 'outline',
      forgetChoice: takeForget(),
    });
  }

  return {
    // La vista monta (o desmonta) el marco.
    attach(element: HTMLIFrameElement | null): void {
      connection?.stop();
      frame = element;
      connection = element
        ? connectGoogleFrame(element, { drawn: () => undefined, ...events })
        : undefined;
      void show();
    },
    show,
    stop: () => connection?.stop(),
  };
}
