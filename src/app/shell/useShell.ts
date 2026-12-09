// El modelo del marco (diseño de app, «Marco»): si se ve la pantalla de entrar o la aplicación, el
// destino del menú que va, la franja de sin conexión y el aviso único con su botón. Al abrirse, la
// aplicación va a Inicio (00 · R1.4); el candado de los 5 minutos está en lock.ts.
import type { Notice } from '@carlos-illobre/app-kit/notices';
import { useStore } from '@carlos-illobre/app-kit/store';
import { api } from '../platform/api.ts';
import { notices } from '../platform/notices.ts';
import { paths, router } from '../platform/router.ts';
import { offlineText } from './connection.ts';
import './lock.ts';
import { signedIn } from './session.ts';

// Los destinos del menú que ya existen (00 · R1.3), en su orden.
export const tabs = ['home', 'more'] as const;
export type Tab = (typeof tabs)[number];

router.navigate(paths.home, { replace: true });

const tabOf = (path: string): Tab => (path === paths.more ? 'more' : 'home');

export type ShellModel = {
  signedIn: boolean;
  tab: Tab;
  go(tab: Tab): void;
  // «Sin conexión · Última actualización: hoy 10:45», o nada con conexión.
  offline: string | undefined;
  notice: Notice | undefined;
  // Tocar el botón del aviso («Deshacer»).
  act(): void;
};

export function useShell(): ShellModel {
  const online = useStore(api.online);
  const lastReplyAt = useStore(api.lastReplyAt);
  return {
    signedIn: useStore(signedIn),
    tab: tabOf(useStore(router.route)),
    go: (tab) => router.navigate(paths[tab]),
    offline: offlineText(online, lastReplyAt, new Date()),
    notice: useStore(notices.current),
    act: notices.act,
  };
}
