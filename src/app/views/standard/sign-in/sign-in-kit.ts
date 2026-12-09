// El conductor de Entrar y de «¿Usar la huella?» para las pruebas (ADR-005): sabe cómo está armada la
// vista y hace de marco de Google, así las pruebas tocan como la persona.
import { screen, waitFor } from '@testing-library/preact';
import { userEvent } from '@testing-library/user-event';

const googleFrame = () => document.querySelector<HTMLIFrameElement>('iframe');

// Un mensaje del marco de Google, como lo manda google-button.html.
const fromGoogle = (data: unknown) => {
  const frame = googleFrame();
  if (!frame) throw new Error('No está el botón de Google');
  dispatchEvent(
    new MessageEvent('message', {
      data,
      origin: location.origin,
      source: frame.contentWindow as Window | null,
    }),
  );
};

export const signInKit = {
  // Lo que ofrece la pantalla para entrar.
  ways: () => ({
    passkey: screen.queryByRole('button', { name: 'Usar la huella' }) !== null,
    google: googleFrame()?.title === 'Entrar con Google',
  }),
  waitForWays: () => waitFor(() => screen.getByTitle('Entrar con Google')),
  usePasskey: () => userEvent.click(screen.getByRole('button', { name: 'Usar la huella' })),
  retry: () => userEvent.click(screen.getByRole('button', { name: 'Reintentar' })),
  googleReady: () => fromGoogle({ type: 'ready' }),
  googleFails: () => fromGoogle({ type: 'failed' }),
  googleDrawn: () => fromGoogle({ type: 'drawn' }),
  // Carlos elige su cuenta en el botón de Google y Google le pasa el pase a la aplicación.
  googleSignsIn: async (credential = 'pase-de-google') => {
    await signInKit.waitForWays();
    fromGoogle({ type: 'credential', credential });
  },
  alert: () => screen.queryByRole('alert')?.textContent ?? null,
  status: () => screen.queryByRole('status')?.textContent ?? null,
  isShown: () => screen.queryByRole('main', { name: 'Entrar' }) !== null,
  offer: () => screen.queryByRole('heading', { name: '¿Usar la huella en este celular?' }) !== null,
  acceptOffer: () => userEvent.click(screen.getByRole('button', { name: 'Sí' })),
  declineOffer: () => userEvent.click(screen.getByRole('button', { name: 'Ahora no' })),
};
