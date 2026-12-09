// El modelo de «¿Usar la huella en este celular?» (01 · pantalla 2; R2.3): se muestra una vez después
// de entrar con Google en un celular que puede usar la huella. «Sí» la habilita; «Ahora no» no
// vuelve a preguntar en este celular (se puede habilitar desde Configuración).
import { useStore } from '@carlos-illobre/app-kit/store';
import { useState } from 'preact/hooks';
import { notices } from '../../platform/notices.ts';
import { declineOffer, offer, trustThisDevice } from './passkey.ts';
import { texts } from './texts.ts';

export type OfferPasskeyModel = {
  visible: boolean;
  busy: boolean;
  accept(): void;
  notNow(): void;
};

export function useOfferPasskey(): OfferPasskeyModel {
  const visible = useStore(offer);
  const [busy, setBusy] = useState(false);
  return {
    visible,
    busy,
    async accept() {
      setBusy(true);
      const trusted = await trustThisDevice();
      setBusy(false);
      if (!trusted) return;
      offer.set(false);
      notices.notify(texts.passkeyEnabled);
    },
    notNow: declineOffer,
  };
}
