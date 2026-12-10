// El modelo del marco (diseño de app, «Marco»): si se ve la pantalla de entrar o la aplicación, el
// destino del menú que va, la franja de sin conexión y el aviso único con su botón. Al abrirse, la
// aplicación va a Inicio (00 · R1.4); el candado de los 5 minutos está en lock.ts.
import type { Notice } from '@carlos-illobre/app-kit/notices';
import { useStore } from '@carlos-illobre/app-kit/store';
import { api } from '../platform/api.ts';
import { type NoticeMark, notices } from '../platform/notices.ts';
import { paths, router } from '../platform/router.ts';
import { offlineText } from './connection.ts';
import './lock.ts';
import { signedIn } from './session.ts';

// Los destinos del menú que ya existen (00 · R1.3), en su orden.
export const tabs = ['home', 'purchases', 'spending', 'products', 'more'] as const;
export type Tab = (typeof tabs)[number];

router.navigate(paths.home, { replace: true });

// Las pantallas que ya existen; Configuración (y lo que cuesta leer tickets, desde ella) y Comercios se
// abren desde Más y dejan Más marcado en el menú; la cámara, la revisión de un ticket y un repetido, desde Inicio;
// de dónde sale la inflación, desde Gastos.
// Una compra, las de otro mes o un producto dejan marcado el destino desde el que se abrieron (el
// aviso de Inicio, una lectura desde Más, la lista de Compras, Productos, la inflación).
export type Screen = keyof typeof paths;
const screenOf = (path: string): Screen => {
  if (path.startsWith(paths.purchasesOf(''))) return 'purchasesOf';
  if (path.startsWith(paths.purchase(''))) return 'purchase';
  if (path.startsWith(paths.inflation(''))) return 'inflation';
  if (path.startsWith(paths.product(''))) return path.endsWith('/merge') ? 'merge' : 'product';
  if (path.startsWith(paths.store(''))) return 'store';
  if (path.startsWith(paths.review(''))) return 'review';
  if (path.startsWith(paths.duplicate(''))) return 'duplicate';
  return (Object.keys(paths) as Screen[]).find((screen) => paths[screen] === path) ?? 'home';
};
let lastTab: Tab = 'home';
// Las compras de otro mes siguen en el destino desde el que se abrieron (Compras, o Gastos).
const tabOf = (screen: Screen): Tab => {
  if (['purchase', 'purchasesOf', 'product', 'merge'].includes(screen)) return lastTab;
  if (['settings', 'readingCosts', 'stores', 'store', 'export'].includes(screen)) return 'more';
  if (screen === 'inflation' || screen === 'accumulated') return 'spending';
  return ['camera', 'review', 'duplicate'].includes(screen) ? 'home' : (screen as Tab);
};

export type ShellModel = {
  signedIn: boolean;
  screen: Screen;
  tab: Tab;
  go(tab: Tab): void;
  // «Volver» de una pantalla que se abrió desde otra.
  back(): void;
  // «Sin conexión · Última actualización: hoy 10:45», o nada con conexión.
  offline: string | undefined;
  notice: Notice<NoticeMark> | undefined;
  // Tocar el botón del aviso («Deshacer»).
  act(): void;
};

export function useShell(): ShellModel {
  const online = useStore(api.online);
  const lastReplyAt = useStore(api.lastReplyAt);
  const screen = screenOf(useStore(router.route));
  lastTab = tabOf(screen);
  return {
    signedIn: useStore(signedIn),
    screen,
    tab: lastTab,
    go: (tab) => router.navigate(paths[tab]),
    back: () => history.back(),
    offline: offlineText(online, lastReplyAt, new Date()),
    notice: useStore(notices.current),
    act: notices.act,
  };
}
