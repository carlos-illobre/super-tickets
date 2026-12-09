// El modelo del marco (diseño de app, «Marco»): si se ve la pantalla de entrar o la aplicación, y el
// aviso único con su botón.
import type { Notice } from '@carlos-illobre/app-kit/notices';
import { useStore } from '@carlos-illobre/app-kit/store';
import { notices } from '../platform/notices.ts';
import { signedIn } from './session.ts';

export type ShellModel = {
  signedIn: boolean;
  notice: Notice | undefined;
  // Tocar el botón del aviso («Deshacer»).
  act(): void;
};

export function useShell(): ShellModel {
  return { signedIn: useStore(signedIn), notice: useStore(notices.current), act: notices.act };
}
