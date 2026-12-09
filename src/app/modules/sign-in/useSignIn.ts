// El modelo de Entrar (01 · pantalla 1; R2): al abrir pregunta si este dispositivo tiene la huella y,
// si la tiene, la pide sin tocar nada (R2.1); si se cancela o falla, quedan «Usar la huella» y el
// botón de Google. Sin conexión no se entra (R2.5). Otra cuenta de Google no entra (R1.2).
import { signWithPasskey } from '@carlos-illobre/sign-in/browser';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { deviceId } from '../../platform/device.ts';
import { enter } from '../../shell/session.ts';
import { signInApi } from './api.ts';
import { createGoogleEntry, googleFramePath } from './google.ts';
import { offer, shouldOffer } from './passkey.ts';

export type SignInState = 'checking' | 'asking-passkey' | 'choose' | 'offline' | 'rejected';

export type SignInModel = {
  state: SignInState;
  // Si este dispositivo tiene la huella habilitada: entonces se ofrece «Usar la huella».
  canUsePasskey: boolean;
  // Si va el botón de Google, en su marco.
  showGoogle: boolean;
  googleFramePath: string;
  googleFrame(frame: HTMLIFrameElement | null): void;
  usePasskey(): void;
  retry(): void;
};

type Flow = { state: SignInState; canUsePasskey: boolean };

type Move = (state: SignInState, canUsePasskey?: boolean) => void;

// El botón de Google: con el pase, entra; otra cuenta queda rechazada (R1.2) y el botón vuelve con
// un `nonce` nuevo.
function useGoogle(move: Move) {
  return useMemo(() => {
    const entry = createGoogleEntry({
      failed: () => move('offline'),
      async credential(credential) {
        const result = await signInApi.google(credential, deviceId());
        if (result.ok) {
          offer.set(await shouldOffer(result.data.offerPasskey));
          return enter();
        }
        if (result.error === 'offline') return move('offline');
        move(result.error === 'not-allowed' ? 'rejected' : 'choose');
        void entry.show();
      },
    });
    return entry;
  }, []);
}

export function useSignIn(): SignInModel {
  const [flow, setFlow] = useState<Flow>({ state: 'checking', canUsePasskey: false });
  const move: Move = (state, canUsePasskey) =>
    setFlow((current) => ({ state, canUsePasskey: canUsePasskey ?? current.canUsePasskey }));
  const google = useGoogle(move);

  async function askPasskey(options: Record<string, unknown>) {
    move('asking-passkey', true);
    const response = await signWithPasskey(options);
    const result = response && (await signInApi.passkey(deviceId(), response));
    if (result?.ok) return enter();
    move(result?.error === 'offline' ? 'offline' : 'choose');
  }

  async function start() {
    move('checking');
    const started = await signInApi.start(deviceId());
    if (!started.ok) return move(started.error === 'offline' ? 'offline' : 'choose');
    const passkey = started.data.passkey;
    if (passkey) return askPasskey(passkey.options);
    move('choose', false);
  }

  useEffect(() => {
    void start();
    return google.stop;
  }, []);

  return {
    ...flow,
    showGoogle: flow.state === 'choose' || flow.state === 'rejected',
    googleFramePath,
    googleFrame: google.attach,
    usePasskey: () => void start(),
    retry: () => void start(),
  };
}
